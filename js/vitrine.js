/* A vitrine, os detalhes e o giro usam as mesmas fotos originais.
   As posições da luz são relativas ao recorte de cada arquivo, antes do espelhamento. */
(function (raiz) {
  const diagonais = new Set(['1797527173765', '1797367461511', '1797616658762', '1797610760274', '1797613656488']);
  const direita = new Set(['5cd67e0d','3ff6d581','11c182a0','f6561671','a4926cde','a3d0e57f','68b816ff','6a326620']);

  // Centro e raios da lente em %, rotação opcional para o perfil.
  const lentes = {
    // BOT X26
    '1797527153164': [15.01,41.93,.20,2.58,13],
    '1797527173765': [28.07,39.56,6.43,4.56],
    '1797527193340': [48.58,35.31,9.54,4.69],
    '1797527213275': [68.24,35.06,6.4,4.81],
    '1797527233356': [84.94,42.84,.25,2.22,-21],
    '1797367329396': [76.4,40.13,5.02,4.27],
    '1797367258684': [85.89,45.62,.22,2.53,-20],
    '1797367396912': [50.63,39.59,8.73,4.06],
    '1797367461511': [34.96,44.58,5.93,4.2],
    '1797367504591': [14.06,42.64,.23,2.6,19],
    '1797616592142': [85.67,44.15,.24,2.55,-19],
    '1797616614907': [75.57,39.48,4.75,4.13],
    '1797616637283': [49.55,39.83,8.35,4.42],
    '1797616658762': [34.79,44.34,5.92,4.35],
    '1797616681015': [13.72,41.71,.22,2.73,18],
    // R-14, SY-Jet e Doska
    '5cd67e0d': [76.42,37.2,5.4,4.2],
    '3ff6d581': [76.59,35.9,4.98,4.2],
    '11c182a0': [76.84,37.6,4.94,4.1],
    'cac6ab79': [24.3,44,4.8,5.5],
    'f6561671': [66.7,34.2,4.3,5.2],
    'a4926cde': [66,31.9,5.1,5.7],
    'a3d0e57f': [67.5,33.4,4.6,5.6],
    '68b816ff': [68.4,33.4,5.2,5.8],
    '6a326620': [67.6,33.1,4.2,5.7],
    // Triciclo SY-Doska
    '1797610692009': [68.34,30.56,2.25,4.25],
    '1797610715391': [77.31,33.03,.5,4.66],
    '1797610737663': [50.31,28,8.09,4.06],
    '1797610760274': [31.69,29.38,3.69,4.13],
    '1797610781956': [24.38,30.26,.38,4.16],
    '1797613592528': [67.42,28.5,4.15,4.44],
    '1797613613833': [77.63,33.33,.44,3.94,5],
    '1797613635172': [50.3,25.44,7.31,3.88],
    '1797613656488': [27.27,32.38,1.74,4.25],
    '1797613677830': [23.25,30.82,.75,4.28,-4],
    // Mochi
    'prata-1': [30.79,50.6,5.45,4.2],
    'prata-2': [50.5,45.3,9.31,4.7],
    'prata-3': [71.34,39.9,6.71,4.5],
    'prata-4': [11.73,42.06,.32,2.61,12],
    'prata-5': [84.46,46.88,.75,3.92,-15],
    'carbono-1': [34.23,47,5.54,4.1],
    'carbono-2': [35.26,42,7.78,4.6],
    'carbono-3': [63.69,38.3,7.32,4.6],
    'carbono-4': [20.7,47.59,2.5,5.14],
    'carbono-5': [81.2,43.32,2.9,4.35],
    'azul-1': [32.25,48.4,6.51,3.8],
    'azul-2': [47.94,41.7,8.64,4.4],
    'azul-3': [63.04,40.4,7.08,4.1],
    'azul-4': [14.6,43.75,.33,2.64,12],
    'vinho-1': [28.42,48.7,3.93,4.2],
    'vinho-2': [50.3,41.1,8.62,4.3],
    'vinho-3': [74.83,39.3,5.87,4.2],
    'vinho-4': [13.28,41.26,.32,2.87,12],
    'vinho-5': [86.93,46.84,.74,4,-15],
    // Mini Moto e patinete
    'e0480a5a': [28.1,44.3,7.7,7.5],
    'beabf8ad': [29,5.6,1.35,.9]
  };

  function chave(src) {
    const arquivo = src.split(/[?#]/)[0].split('/').pop().replace(/\.webp$/i, '');
    return arquivo.match(/\d{13}$/)?.[0] || arquivo.match(/^[0-9a-f]{8}(?=-)/i)?.[0] || arquivo;
  }

  function ordenar(modelos, ofertas) {
    const ids = Array.isArray(ofertas?.ids) ? [...new Set(ofertas.ids)] : [];
    const ordem = new Map(ids.map((id, i) => [id, i]));
    function prioridade(m) {
      if (esgotado(m)) return ids.length + 2;
      if (m.visivel !== false && m.preco > 0 && ordem.has(m.id)) return ordem.get(m.id);
      return ids.length + (m.categoria === 'scooters' ? 0 : 1);
    }
    return [...modelos].sort((a, b) => prioridade(a) - prioridade(b));
  }

  function capa(modelo, k) {
    const fotos = modelo.cores[k]?.fotos || [];
    return fotos.find(f => diagonais.has(chave(f.src))) || fotos.find(f => f.graus === 315) || fotos[0];
  }

  function lente(src) {
    const id = chave(src);
    return Object.hasOwn(lentes, id) ? lentes[id] : null;
  }

  function acender(camada, img) {
    const dados = lente(img.src);
    if (!dados || !img.naturalWidth || img.parentNode !== camada) return;
    const [x, y, rx, ry, angulo = 0] = dados;
    const w = img.naturalWidth, h = img.naturalHeight;
    const a = rx * w / 100, b = ry * h / 100;
    const perfil = a < b * .24;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    svg.setAttribute('preserveAspectRatio', 'xMidYMax meet');
    // A luz segue o mesmo encaixe da foto, mesmo durante a transição do giro.
    const grupo = document.createElementNS(svg.namespaceURI, 'g');
    grupo.setAttribute('transform', 'translate(' + x*w/100 + ' ' + y*h/100 + ') rotate(' + angulo + ')');
    function elipse(raioX, raioY, tinta, opacidade) {
      const forma = document.createElementNS(svg.namespaceURI, 'ellipse');
      forma.setAttribute('rx', raioX);
      forma.setAttribute('ry', raioY);
      forma.setAttribute('fill', tinta);
      forma.setAttribute('opacity', opacidade);
      grupo.append(forma);
    }
    elipse(b * (perfil ? 1.55 : 3.55), b * (perfil ? 1.65 : 3.15), 'url(#halo-led)', perfil ? .56 : .9);
    elipse(a, b, 'url(#lente-led)', perfil ? .78 : 1);
    if (!perfil) elipse(b * 2.45, b * .055, 'url(#lente-led)', .31);
    svg.append(grupo);
    camada.append(svg);
  }

  function colocar(camada, img, alinhar = false) {
    camada.replaceChildren(img);
    camada.classList.toggle('espelhar', alinhar && direita.has(chave(img.src)));
    if (img.complete) acender(camada, img);
    else img.addEventListener('load', () => acender(camada, img), { once: true });
  }

  const { esgotado } = raiz ? raiz.Regras : require('./regras.js');

  function quadro(img, alinhar = false, modelo) {
    const camada = document.createElement('span');
    camada.className = esgotado(modelo) ? 'livre esgotado' : 'livre';
    colocar(camada, img, alinhar);
    return camada;
  }

  const Vitrine = { ordenar, capa, lente, esgotado, quadro, colocar };
  if (typeof module !== 'undefined' && module.exports) module.exports = Vitrine;
  if (raiz) raiz.Vitrine = Vitrine;
})(typeof window === 'undefined' ? null : window);
