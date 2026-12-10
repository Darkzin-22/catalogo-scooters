/* Gera supabase/esquema.sql (tabelas, regras de acesso, funções, espaço das fotos e os produtos iniciais)
   a partir do catalogo.json. Uso: node ferramentas/gera-sql.js
   Aceita o formato antigo do catalogo.json ({modelos}) e o novo ({config, produtos}). */
const fs = require('node:fs');
const path = require('node:path');

const CONFIG_PADRAO = { tema: 'showroom', taxa_cartao: 0.179, parcelas_cartao: 21 };
const NOVIDADES = ['r-14'];
const TIPOS_EVENTO = ['visita', 'secao', 'rolagem', 'foto_vista', 'foto_clique', 'modelo', 'cor', 'whatsapp', 'tempo'];

function paraLinhas(catalogo) {
  if (Array.isArray(catalogo.produtos)) return catalogo.produtos;
  return catalogo.modelos.map((m, i) => ({
    id: m.id,
    nome: m.nome,
    tipo: m.tipo,
    categoria: m.categoria,
    ordem: i * 10,
    visivel: true,
    novidade: NOVIDADES.includes(m.id),
    cor_capa: m.cor_capa || 0,
    preco: m.preco,
    preco_prazo: m.preco_prazo,
    parcelas_carne: (m.crediario && m.crediario.parcelas) || 18,
    cores: m.cores || [],
    especificacoes: m.especificacoes || []
  }));
}

function catalogoNovo(catalogo) {
  return { config: { ...CONFIG_PADRAO, ...(catalogo.config || {}) }, produtos: paraLinhas(catalogo) };
}

const txt = v => `'${String(v).replace(/'/g, "''")}'`;
const lista = a => (a.length ? `array[${a.map(txt).join(', ')}]::text[]` : `'{}'::text[]`);

function insertProduto(p) {
  return `insert into public.produtos (id, nome, tipo, categoria, ordem, visivel, novidade, cor_capa, preco, preco_prazo, parcelas_carne, cores, especificacoes)
values (${txt(p.id)}, ${txt(p.nome)}, ${txt(p.tipo)}, ${txt(p.categoria)}, ${p.ordem}, ${p.visivel}, ${p.novidade}, ${p.cor_capa}, ${p.preco}, ${p.preco_prazo}, ${p.parcelas_carne},
  ${txt(JSON.stringify(p.cores))}::jsonb,
  ${lista(p.especificacoes)})
on conflict (id) do nothing;`;
}

function geraSql(catalogo) {
  const produtos = paraLinhas(catalogo);
  return `-- Catálogo de scooters · banco do Supabase
-- Cole este texto inteiro no SQL Editor do Supabase e clique em Run. Pode rodar de novo sem estragar nada:
-- o que já existe fica como está (os produtos editados no painel não são sobrescritos).

-- ===== quem é o dono =====
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create or replace function public.eh_admin() returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

-- ===== configuração do site (uma linha só) =====
create table if not exists public.config (
  id int primary key default 1 check (id = 1),
  tema text not null default 'showroom',
  taxa_cartao numeric(6,4) not null default 0.179 check (taxa_cartao >= 0 and taxa_cartao < 1),
  parcelas_cartao int not null default 21 check (parcelas_cartao between 1 and 48),
  atualizado_em timestamptz not null default now()
);
insert into public.config (id) values (1) on conflict (id) do nothing;

-- ===== produtos =====
create table if not exists public.produtos (
  id text primary key,
  nome text not null,
  tipo text not null,
  categoria text not null check (categoria in ('scooters', 'infantil', 'patinetes')),
  ordem int not null default 0,
  visivel boolean not null default true,
  novidade boolean not null default false,
  cor_capa int not null default 0,
  preco int not null check (preco > 0),
  preco_prazo int not null check (preco_prazo > 0),
  parcelas_carne int not null default 18 check (parcelas_carne between 1 and 48),
  cores jsonb not null default '[]'::jsonb,
  especificacoes text[] not null default '{}',
  atualizado_em timestamptz not null default now()
);

-- ===== estatísticas anônimas =====
create table if not exists public.eventos (
  id bigint generated always as identity primary key,
  criado_em timestamptz not null default now(),
  visitante text not null,
  visita text not null,
  tipo text not null,
  alvo text,
  detalhe jsonb
);
create index if not exists eventos_criado_em on public.eventos (criado_em);
create index if not exists eventos_tipo_criado_em on public.eventos (tipo, criado_em);

-- ===== data da última mudança =====
create or replace function public.marca_atualizacao() returns trigger
language plpgsql set search_path = public
as $$ begin new.atualizado_em := now(); return new; end $$;
drop trigger if exists produtos_atualizado on public.produtos;
create trigger produtos_atualizado before update on public.produtos for each row execute function public.marca_atualizacao();
drop trigger if exists config_atualizado on public.config;
create trigger config_atualizado before update on public.config for each row execute function public.marca_atualizacao();

-- ===== regras de acesso =====
alter table public.admins enable row level security;
alter table public.config enable row level security;
alter table public.produtos enable row level security;
alter table public.eventos enable row level security;

revoke all on public.admins, public.config, public.produtos, public.eventos from anon, authenticated;
grant select on public.produtos, public.config to anon, authenticated;
grant insert, update, delete on public.produtos to authenticated;
grant update on public.config to authenticated;
grant select on public.eventos, public.admins to authenticated;

drop policy if exists produtos_ler on public.produtos;
create policy produtos_ler on public.produtos for select to anon, authenticated using (visivel or public.eh_admin());
drop policy if exists produtos_inserir on public.produtos;
create policy produtos_inserir on public.produtos for insert to authenticated with check (public.eh_admin());
drop policy if exists produtos_mudar on public.produtos;
create policy produtos_mudar on public.produtos for update to authenticated using (public.eh_admin()) with check (public.eh_admin());
drop policy if exists produtos_apagar on public.produtos;
create policy produtos_apagar on public.produtos for delete to authenticated using (public.eh_admin());

drop policy if exists config_ler on public.config;
create policy config_ler on public.config for select to anon, authenticated using (true);
drop policy if exists config_mudar on public.config;
create policy config_mudar on public.config for update to authenticated using (public.eh_admin()) with check (public.eh_admin());

drop policy if exists eventos_ler on public.eventos;
create policy eventos_ler on public.eventos for select to authenticated using (public.eh_admin());

drop policy if exists admins_ler on public.admins;
create policy admins_ler on public.admins for select to authenticated using (user_id = auth.uid());

-- ===== o site registra eventos só por esta função, que confere tudo o que chega =====
create or replace function public.registrar_eventos(lote jsonb) returns integer
language plpgsql security definer set search_path = public
as $$
declare
  item jsonb;
  n integer := 0;
begin
  if lote is null or jsonb_typeof(lote) <> 'array' then return 0; end if;
  for item in select value from jsonb_array_elements(lote) limit 50 loop
    continue when jsonb_typeof(item) <> 'object';
    continue when coalesce(item->>'tipo', '') not in (${TIPOS_EVENTO.map(txt).join(', ')});
    continue when coalesce(item->>'visitante', '') = '' or coalesce(item->>'visita', '') = '';
    continue when item->'detalhe' is not null and jsonb_typeof(item->'detalhe') <> 'null'
      and (jsonb_typeof(item->'detalhe') <> 'object' or length((item->'detalhe')::text) > 1000);
    insert into public.eventos (visitante, visita, tipo, alvo, detalhe)
    values (left(item->>'visitante', 40), left(item->>'visita', 40), item->>'tipo', left(item->>'alvo', 300),
            case when jsonb_typeof(item->'detalhe') = 'object' then item->'detalhe' end);
    n := n + 1;
  end loop;
  return n;
end $$;

-- ===== resumo das estatísticas para o painel (só o dono enxerga os eventos) =====
create or replace function public.painel_estatisticas(desde timestamptz default null) returns jsonb
language sql stable security invoker set search_path = public
as $$
with ev as (
  select * from public.eventos
  where (desde is null or criado_em >= desde) and visitante <> 'teste-seguranca'
),
fotos as (
  select tipo, alvo as src, detalhe->>'produto' as produto, detalhe->>'cor' as cor, count(*) as n
  from ev where tipo in ('foto_vista', 'foto_clique') and alvo is not null
  group by tipo, alvo, detalhe->>'produto', detalhe->>'cor'
)
select jsonb_build_object(
  'totais', jsonb_build_object(
    'visitantes', (select count(distinct visitante) from ev),
    'visitas', (select count(distinct visita) from ev),
    'simulacoes', (select count(*) from ev where tipo = 'whatsapp' and detalhe ? 'produto'),
    'tempo_medio_s', (select coalesce(round(avg((detalhe->>'segundos')::numeric)), 0) from ev
                      where tipo = 'tempo' and detalhe->>'segundos' ~ '^[0-9]+(\\.[0-9]+)?$')
  ),
  'por_dia', (select coalesce(jsonb_agg(d order by d.dia), '[]'::jsonb) from (
      select to_char(criado_em at time zone 'America/Sao_Paulo', 'YYYY-MM-DD') as dia,
             count(distinct visita) as visitas, count(distinct visitante) as visitantes
      from ev group by 1) d),
  'secoes', (select coalesce(jsonb_agg(s), '[]'::jsonb) from (
      select alvo as secao, count(distinct visita) as visitas from ev where tipo = 'secao' group by alvo) s),
  'fotos_vistas', (select coalesce(jsonb_agg(f order by f.n desc), '[]'::jsonb) from (
      select src, produto, cor, n from fotos where tipo = 'foto_vista' order by n desc limit 12) f),
  'fotos_clicadas', (select coalesce(jsonb_agg(f order by f.n desc), '[]'::jsonb) from (
      select src, produto, cor, n from fotos where tipo = 'foto_clique' order by n desc limit 12) f),
  'produtos', (select coalesce(jsonb_agg(p order by p.vistas desc), '[]'::jsonb) from (
      select detalhe->>'produto' as id,
             count(*) filter (where tipo = 'foto_vista') as vistas,
             count(*) filter (where tipo = 'foto_clique') as cliques,
             count(*) filter (where tipo = 'whatsapp') as simulacoes
      from ev where detalhe ? 'produto' group by 1) p),
  'origens', (select coalesce(jsonb_agg(o order by o.n desc), '[]'::jsonb) from (
      select coalesce(detalhe->>'origem', 'direto') as origem, count(*) as n from ev where tipo = 'visita' group by 1) o),
  'dispositivos', (select coalesce(jsonb_agg(x order by x.n desc), '[]'::jsonb) from (
      select coalesce(detalhe->>'dispositivo', 'celular') as tipo, count(*) as n from ev where tipo = 'visita' group by 1) x)
)
$$;

revoke all on function public.eh_admin() from public;
revoke all on function public.registrar_eventos(jsonb) from public;
revoke all on function public.painel_estatisticas(timestamptz) from public;
revoke all on function public.marca_atualizacao() from public;
grant execute on function public.eh_admin() to anon, authenticated;
grant execute on function public.registrar_eventos(jsonb) to anon, authenticated;
grant execute on function public.painel_estatisticas(timestamptz) to authenticated;

-- ===== espaço das fotos (qualquer um vê; só o dono envia, troca e apaga) =====
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 5242880, array['image/webp', 'image/png', 'image/jpeg'])
on conflict (id) do nothing;

drop policy if exists fotos_dono_ler on storage.objects;
create policy fotos_dono_ler on storage.objects for select to authenticated using (bucket_id = 'fotos' and public.eh_admin());
drop policy if exists fotos_dono_enviar on storage.objects;
create policy fotos_dono_enviar on storage.objects for insert to authenticated with check (bucket_id = 'fotos' and public.eh_admin());
drop policy if exists fotos_dono_mudar on storage.objects;
create policy fotos_dono_mudar on storage.objects for update to authenticated using (bucket_id = 'fotos' and public.eh_admin()) with check (bucket_id = 'fotos' and public.eh_admin());
drop policy if exists fotos_dono_apagar on storage.objects;
create policy fotos_dono_apagar on storage.objects for delete to authenticated using (bucket_id = 'fotos' and public.eh_admin());

-- ===== produtos de hoje =====
${produtos.map(insertProduto).join('\n\n')}
`;
}

if (require.main === module) {
  const raiz = path.join(__dirname, '..');
  const catalogo = JSON.parse(fs.readFileSync(path.join(raiz, 'catalogo.json'), 'utf8'));
  fs.mkdirSync(path.join(raiz, 'supabase'), { recursive: true });
  fs.writeFileSync(path.join(raiz, 'supabase', 'esquema.sql'), geraSql(catalogo));
  console.log('supabase/esquema.sql gerado com', paraLinhas(catalogo).length, 'produtos');
}

module.exports = { paraLinhas, catalogoNovo, geraSql, CONFIG_PADRAO, TIPOS_EVENTO };
