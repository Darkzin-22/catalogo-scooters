-- Catálogo de scooters · banco do Supabase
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
    continue when coalesce(item->>'tipo', '') not in ('visita', 'secao', 'rolagem', 'foto_vista', 'foto_clique', 'modelo', 'cor', 'whatsapp', 'tempo');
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
                      where tipo = 'tempo' and detalhe->>'segundos' ~ '^[0-9]+(\.[0-9]+)?$')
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
insert into public.produtos (id, nome, tipo, categoria, ordem, visivel, novidade, cor_capa, preco, preco_prazo, parcelas_carne, cores, especificacoes)
values ('x26-mochi', 'X26 Mochi', 'Scooter elétrica', 'scooters', 0, true, false, 0, 899999, 1199999, 18,
  '[{"nome":"Prata","amostra":"#d9dadc","fotos":[{"angulo":"Diagonal 1","src":"fotos/x26/prata-1.webp","recorte":true,"graus":315},{"angulo":"Frente","src":"fotos/x26/prata-2.webp","recorte":true,"graus":0},{"angulo":"Diagonal 2","src":"fotos/x26/prata-3.webp","recorte":true,"graus":45},{"angulo":"Lado 1","src":"fotos/x26/prata-4.webp","recorte":true,"graus":270},{"angulo":"Lado 2","src":"fotos/x26/prata-5.webp","recorte":true,"graus":90},{"angulo":"Traseira 1","src":"fotos/x26/prata-6.webp","recorte":true,"graus":225},{"angulo":"Traseira 2","src":"fotos/x26/prata-7.webp","recorte":true,"graus":135},{"angulo":"Guidão","src":"fotos/x26/prata-8.webp","recorte":true}]},{"nome":"Carbono","amostra":"#2d2d31","fotos":[{"angulo":"Diagonal 1","src":"fotos/x26/carbono-1.webp","recorte":true,"graus":315},{"angulo":"Frente","src":"fotos/x26/carbono-2.webp","recorte":true,"graus":0},{"angulo":"Diagonal 2","src":"fotos/x26/carbono-3.webp","recorte":true,"graus":45},{"angulo":"Lado 1","src":"fotos/x26/carbono-4.webp","recorte":true,"graus":270},{"angulo":"Lado 2","src":"fotos/x26/carbono-5.webp","recorte":true,"graus":90},{"angulo":"Traseira","src":"fotos/x26/carbono-6.webp","recorte":true,"graus":180},{"angulo":"Guidão","src":"fotos/x26/carbono-7.webp","recorte":true}]},{"nome":"Azul","amostra":"#2347c9","fotos":[{"angulo":"Diagonal 1","src":"fotos/x26/azul-1.webp","recorte":true,"graus":315},{"angulo":"Frente","src":"fotos/x26/azul-2.webp","recorte":true,"graus":0},{"angulo":"Diagonal 2","src":"fotos/x26/azul-3.webp","recorte":true,"graus":45},{"angulo":"Lado","src":"fotos/x26/azul-4.webp","recorte":true,"graus":270},{"angulo":"Traseira 1","src":"fotos/x26/azul-5.webp","recorte":true,"graus":135},{"angulo":"Traseira 2","src":"fotos/x26/azul-6.webp","recorte":true,"graus":225},{"angulo":"Traseira 3","src":"fotos/x26/azul-7.webp","recorte":true,"graus":180},{"angulo":"Guidão","src":"fotos/x26/azul-8.webp","recorte":true}]},{"nome":"Vinho","amostra":"#7a1730","fotos":[{"angulo":"Diagonal 1","src":"fotos/x26/vinho-1.webp","recorte":true,"graus":315},{"angulo":"Frente","src":"fotos/x26/vinho-2.webp","recorte":true,"graus":0},{"angulo":"Diagonal 2","src":"fotos/x26/vinho-3.webp","recorte":true,"graus":45},{"angulo":"Lado 1","src":"fotos/x26/vinho-4.webp","recorte":true,"graus":270},{"angulo":"Lado 2","src":"fotos/x26/vinho-5.webp","recorte":true,"graus":90},{"angulo":"Traseira","src":"fotos/x26/vinho-6.webp","recorte":true,"graus":135},{"angulo":"Guidão","src":"fotos/x26/vinho-7.webp","recorte":true}]}]'::jsonb,
  array['Potência: 1.000 W', 'Velocidade máxima: 32 km/h', 'Pneu largo', 'Autopropelido (Resolução CONTRAN 996)']::text[])
on conflict (id) do nothing;

insert into public.produtos (id, nome, tipo, categoria, ordem, visivel, novidade, cor_capa, preco, preco_prazo, parcelas_carne, cores, especificacoes)
values ('r-14', 'R-14', 'Scooter elétrica', 'scooters', 10, true, true, 0, 799999, 1099999, 18,
  '[{"nome":"Vermelha","amostra":"#b3121c","fotos":[{"angulo":"Principal","src":"fotos/recorte/5cd67e0d-7821-4b92-94a5-66e207e5e290.webp","recorte":true}]},{"nome":"Carbono","amostra":"#2d2d31","fotos":[{"angulo":"Principal","src":"fotos/recorte/3ff6d581-f9dd-4e2b-a808-c3bc49cd7a7f.webp","recorte":true}]},{"nome":"Branca","amostra":"#f1f1f1","fotos":[{"angulo":"Principal","src":"fotos/recorte/11c182a0-0ea9-47c5-b22d-64c3ac158db3.webp","recorte":true}]}]'::jsonb,
  '{}'::text[])
on conflict (id) do nothing;

insert into public.produtos (id, nome, tipo, categoria, ordem, visivel, novidade, cor_capa, preco, preco_prazo, parcelas_carne, cores, especificacoes)
values ('sy-jet', 'SY-Jet', 'Scooter elétrica', 'scooters', 20, true, false, 0, 899999, 1199999, 18,
  '[{"nome":"Azul","amostra":"#2149c9","fotos":[{"angulo":"Principal","src":"fotos/recorte/cac6ab79-774e-4fb2-945f-41587b090107.webp","recorte":true}]}]'::jsonb,
  array['Potência: 1.000 W aprimorada', 'Velocidade máxima: 32 km/h', 'Autonomia: 45 a 60 km', 'Capacidade: até 150 kg', 'Alarme', 'Suspensão e amortecedores', 'Bagageiro']::text[])
on conflict (id) do nothing;

insert into public.produtos (id, nome, tipo, categoria, ordem, visivel, novidade, cor_capa, preco, preco_prazo, parcelas_carne, cores, especificacoes)
values ('doska-dsk-7', 'Doska DSK-7', 'Scooter elétrica', 'scooters', 30, true, false, 2, 499999, 699999, 18,
  '[{"nome":"Preta","amostra":"#1d1d20","fotos":[{"angulo":"Principal","src":"fotos/recorte/f6561671-9443-4724-a77e-8a072abb1c18.webp","recorte":true}]},{"nome":"Azul","amostra":"#2063b8","fotos":[{"angulo":"Principal","src":"fotos/recorte/a4926cde-1497-41fa-962a-dbf20df14b17.webp","recorte":true}]},{"nome":"Vermelha","amostra":"#d42a2f","fotos":[{"angulo":"Principal","src":"fotos/recorte/a3d0e57f-738f-4e61-94b8-dd1c9a67bdac.webp","recorte":true}]},{"nome":"Verde-sálvia","amostra":"#a5b796","fotos":[{"angulo":"Principal","src":"fotos/recorte/68b816ff-0480-4947-b512-e6f2277ac0c2.webp","recorte":true}]},{"nome":"Branca","amostra":"#f1f1f1","fotos":[{"angulo":"Principal","src":"fotos/recorte/6a326620-0331-4d79-bbea-84b68f31e79e.webp","recorte":true}]}]'::jsonb,
  array['Potência: 1.000 W', 'Velocidade máxima: 32 km/h', 'Autonomia: 40 a 50 km', 'Capacidade: até 120 kg', 'Bluetooth', 'Alarme', 'Suspensão e amortecedores']::text[])
on conflict (id) do nothing;

insert into public.produtos (id, nome, tipo, categoria, ordem, visivel, novidade, cor_capa, preco, preco_prazo, parcelas_carne, cores, especificacoes)
values ('moto-off-road', 'Off-Road', 'Moto elétrica infantil', 'infantil', 40, true, false, 0, 249999, 329999, 10,
  '[{"nome":"Vermelha","amostra":"#c9222b","fotos":[{"angulo":"Principal","src":"fotos/recorte/1cd395fe-8e64-44df-908b-fcf8f37101b3.webp","recorte":true}]},{"nome":"Branca e verde","amostra":"linear-gradient(135deg,#f3f3f3 50%,#4fcf3a 50%)","fotos":[{"angulo":"Principal","src":"fotos/recorte/73814e6c-409d-4168-9b24-f71e86423419.webp","recorte":true}]}]'::jsonb,
  array['Motor elétrico: 350 W', 'Velocidade máxima: aproximadamente 20 a 25 km/h', 'Autonomia: aproximadamente 10 a 15 km', 'Capacidade de carga: aproximadamente 50 a 80 kg', 'Suspensão integrada', 'Suspensão dianteira', 'Amortecimento traseiro', 'Freio a disco traseiro']::text[])
on conflict (id) do nothing;

insert into public.produtos (id, nome, tipo, categoria, ordem, visivel, novidade, cor_capa, preco, preco_prazo, parcelas_carne, cores, especificacoes)
values ('mini-moto', 'Mini Moto', 'Moto elétrica infantil', 'infantil', 50, true, false, 0, 249999, 329999, 10,
  '[{"nome":"Grafite colorido","amostra":"conic-gradient(#ff3fa4,#ffd23f,#3fd0ff,#7b3fff,#ff3fa4)","fotos":[{"angulo":"Principal","src":"fotos/recorte/e0480a5a-9b07-4ae2-9dfe-201a7216cf99.webp","recorte":true}]}]'::jsonb,
  array['Motor elétrico: 350 W', 'Velocidade máxima: aproximadamente 20 a 25 km/h', 'Autonomia: aproximadamente 10 a 15 km', 'Capacidade de carga: aproximadamente 50 a 80 kg', 'Suspensão integrada', 'Suspensão dianteira', 'Amortecimento traseiro', 'Freio a disco traseiro']::text[])
on conflict (id) do nothing;

insert into public.produtos (id, nome, tipo, categoria, ordem, visivel, novidade, cor_capa, preco, preco_prazo, parcelas_carne, cores, especificacoes)
values ('patinete-mr3', 'Audisat MR-3', 'Patinete elétrico', 'patinetes', 60, true, false, 0, 219999, 264999, 10,
  '[{"nome":"Preto","amostra":"#2a2a2e","fotos":[{"angulo":"Principal","src":"fotos/recorte/beabf8ad-c84e-47a5-9579-02dc2dabedd3.webp","recorte":true}]}]'::jsonb,
  array['Motor elétrico: 350 W', 'Velocidade máxima: 25 km/h', 'Rodas: 8,5 polegadas', 'Capacidade: até 120 kg', 'Estrutura dobrável', 'Freio dianteiro: eletrônico', 'Freio traseiro: a disco']::text[])
on conflict (id) do nothing;

insert into public.produtos (id, nome, tipo, categoria, ordem, visivel, novidade, cor_capa, preco, preco_prazo, parcelas_carne, cores, especificacoes)
values ('carrinho-drift', 'Drift', 'Carrinho elétrico infantil', 'infantil', 70, true, false, 0, 149999, 179999, 10,
  '[{"nome":"Roxo galáxia","amostra":"linear-gradient(135deg,#7b3fe4,#e94fb0)","fotos":[{"angulo":"Principal","src":"fotos/recorte/2cbac7bd-ed35-4ceb-a74c-cce03eb99597.webp","recorte":true}]},{"nome":"Rosa","amostra":"#f06aa8","fotos":[{"angulo":"Principal","src":"fotos/recorte/70a9a76e-c5d6-4f03-9636-6bd90be1c790.webp","recorte":true}]},{"nome":"Fogo","amostra":"linear-gradient(135deg,#ff8a1a,#d61f1f 60%,#2a57ff)","fotos":[{"angulo":"Principal","src":"fotos/recorte/6fded1b0-b679-470e-b86c-c881c60e2c90.webp","recorte":true}]},{"nome":"Azul","amostra":"#1f45d6","fotos":[{"angulo":"Principal","src":"fotos/recorte/2c3c70aa-d403-4bd4-a5b9-439c33a44efb.webp","recorte":true}]},{"nome":"Preto","amostra":"#15151a","fotos":[{"angulo":"Principal","src":"fotos/recorte/94b2554e-aa2c-4a97-9c84-a9ff1a753947.webp","recorte":true}]}]'::jsonb,
  array['Motor elétrico: 350 W', 'Velocidade máxima: até 15 km/h', 'Duração da bateria: aproximadamente 1 hora e 30 minutos', 'Tempo de recarga: aproximadamente 2 a 3 horas', 'Rodas traseiras giratórias para drift', 'Banco esportivo ergonômico', 'Pedaleiras reforçadas', 'Chassi metálico resistente']::text[])
on conflict (id) do nothing;
