/* Cópia diária: baixa o catálogo do Supabase e grava catalogo.json (e as fotos novas em fotos/enviadas/),
   para o site continuar funcionando se o Supabase falhar. Roda no GitHub Actions (.github/workflows/copia-diaria.yml)
   e só usa a chave pública: lê o mesmo que qualquer visitante do site. */
const fs = require('fs');
const path = require('path');
const Regras = require('../js/regras.js');
const { temaDoCatalogo } = require('../js/dados.js');

const CAMPOS = ['id', 'nome', 'tipo', 'categoria', 'ordem', 'visivel', 'novidade', 'cor_capa', 'preco', 'preco_prazo', 'parcelas_carne', 'cores', 'especificacoes'];
const CONFIG_PADRAO = { tema: 'showroom', taxa_cartao: 0.179, parcelas_cartao: 21 };
const LIMITE_FOTO = 5 * 1024 * 1024;

const prefixoFotos = supabaseUrl => supabaseUrl.replace(/\/+$/, '') + '/storage/v1/object/public/fotos/';

/* https://…/fotos/produtos/<id>/<cor>/<n>.webp  →  fotos/enviadas/<id>-<cor>-<n>.webp */
function nomeLocal(src, supabaseUrl) {
  if (typeof src !== 'string' || !supabaseUrl) return null;
  const prefixo = prefixoFotos(supabaseUrl);
  if (!src.startsWith(prefixo)) return null;
  const partes = src.slice(prefixo.length).split('/');
  if (partes.length < 2 || !partes.every(p => /^[\w-]+(\.(webp|png|jpe?g))?$/i.test(p))) return null;
  if (!/\.(webp|png|jpe?g)$/i.test(partes[partes.length - 1])) return null;
  if (partes[0] === 'produtos') partes.shift();
  return 'fotos/enviadas/' + partes.join('-');
}

function montaCopia(produtos, config, fotosLocais) {
  const cfg = { ...CONFIG_PADRAO };
  if (config) {
    if (typeof config.tema === 'string' && config.tema) cfg.tema = temaDoCatalogo(config);
    if (Number(config.taxa_cartao) >= 0 && Number(config.taxa_cartao) < 1) cfg.taxa_cartao = Number(config.taxa_cartao);
    if (Number(config.parcelas_cartao) >= 1) cfg.parcelas_cartao = Number(config.parcelas_cartao);
  }
  const lista = (produtos || []).filter(p => p.visivel !== false).sort((a, b) => (a.ordem || 0) - (b.ordem || 0)).map(p => {
    const linha = {};
    for (const c of CAMPOS) linha[c] = p[c];
    linha.cores = (p.cores || []).map(cor => ({
      ...cor,
      fotos: (cor.fotos || []).map(f => (fotosLocais.has(f.src) ? { ...f, src: fotosLocais.get(f.src) } : { ...f }))
    }));
    return Regras.precosDeVenda(linha);
  });
  return { config: cfg, produtos: lista };
}

function leConfigJs(texto) {
  const pega = nome => { const m = new RegExp(nome + "\\s*:\\s*['\"]([^'\"]*)['\"]").exec(texto); return m ? m[1].trim() : ''; };
  return { supabaseUrl: pega('supabaseUrl'), supabaseKey: pega('supabaseKey') };
}

module.exports = { nomeLocal, montaCopia, leConfigJs, CONFIG_PADRAO };

/* ---------- rodando de verdade: node ferramentas/copia-catalogo.js ---------- */
async function principal() {
  const raizRepo = path.join(__dirname, '..');
  const { supabaseUrl, supabaseKey } = leConfigJs(fs.readFileSync(path.join(raizRepo, 'config.js'), 'utf8'));
  if (!supabaseUrl || !supabaseKey) { console.log('config.js ainda sem Supabase: nada para copiar.'); return; }
  const base = supabaseUrl.replace(/\/+$/, '') + '/rest/v1/';
  const pede = async caminho => {
    const r = await fetch(base + caminho, { headers: { apikey: supabaseKey, Accept: 'application/json' } });
    if (!r.ok) throw new Error(`Supabase respondeu ${r.status} em ${caminho.split('?')[0]}`);
    return r.json();
  };
  const [produtos, configs] = await Promise.all([
    pede('produtos?select=*&visivel=eq.true&order=ordem'),
    pede('config?select=tema,atualizado_em,taxa_cartao,parcelas_cartao&id=eq.1')
  ]);
  if (!Array.isArray(produtos) || !produtos.length) throw new Error('O Supabase não devolveu nenhum produto; a cópia antiga fica como está.');

  const locais = new Map();
  for (const p of produtos) for (const cor of p.cores || []) for (const f of cor.fotos || []) {
    const local = nomeLocal(f.src, supabaseUrl);
    if (!local || locais.has(f.src)) continue;
    const destino = path.join(raizRepo, local);
    if (!fs.existsSync(destino)) {
      try {
        const r = await fetch(f.src);
        const tipo = r.headers.get('content-type') || '';
        const dados = Buffer.from(await r.arrayBuffer());
        if (!r.ok || !tipo.startsWith('image/') || dados.length > LIMITE_FOTO) throw new Error(`resposta ${r.status} ${tipo}`);
        fs.mkdirSync(path.dirname(destino), { recursive: true });
        fs.writeFileSync(destino, dados);
        console.log('Foto nova:', local);
      } catch (e) {
        console.log('Não baixou', f.src, '-', e.message, '(fica o endereço do Supabase)');
        continue;
      }
    }
    locais.set(f.src, local);
  }

  const copia = montaCopia(produtos, configs[0], locais);
  fs.writeFileSync(path.join(raizRepo, 'catalogo.json'), JSON.stringify(copia, null, 1) + '\n');
  console.log(`catalogo.json: ${copia.produtos.length} produtos, visual ${copia.config.tema}.`);
}

if (require.main === module) principal().catch(e => { console.error('Cópia falhou:', e.message); process.exit(1); });
