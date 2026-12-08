/* Linha do tempo do Mundo Conhecido: sem bibliotecas, sem build.
   Dados em dados.js (window.DADOS), gerados por obras/mundo-conhecido/linha-do-tempo-web/build.mjs */
(() => {
'use strict';
const D = window.DADOS;
const NOME_SEGREDO = 'Ainda por revelar';
const MESTRE = D.versao === 'mestre';

// ---------- dados ----------
const faixas = D.faixas.filter(f => D.blocos.some(b => b.faixa === f.id) || D.eventos.some(e => e.faixa === f.id));
const faixaPorId = new Map(faixas.map(f => [f.id, f]));
const itens = [
  ...D.blocos.map(b => ({ ...b, tipo: 'b' })),
  ...D.eventos.map(e => ({ ...e, tipo: 'e', nivel: 9 })),
].filter(x => x.inicio != null && faixaPorId.has(x.faixa));
const porId = new Map(itens.map(x => [x.id, x]));
const filhos = new Map();
for (const x of itens) if (x.pai && porId.has(x.pai)) {
  if (!filhos.has(x.pai)) filhos.set(x.pai, []);
  filhos.get(x.pai).push(x);
}
for (const l of filhos.values()) l.sort((a, b) => a.inicio - b.inicio || a.nivel - b.nivel);
const vizinhos = new Map();
for (const l of D.ligacoes) {
  for (const [a, b] of [[l.de, l.para], [l.para, l.de]]) {
    if (!vizinhos.has(a)) vizinhos.set(a, []);
    vizinhos.get(a).push({ id: b, rotulo: l.rotulo });
  }
}
let tMin = Math.min(...itens.map(x => x.inicio)), tMax = Math.max(...itens.map(x => x.fim));
const pad0 = (tMax - tMin) * 0.02;
const EXT = [tMin - pad0, tMax + pad0];
// fim do tempo com data: o maior ano que não é sem_data
const ULTIMO_DATADO = Math.max(1583, ...itens.filter(x => !x.sem_data).map(x => x.fim));
const ERAS = [
  { n: 'Antes do tempo', a: EXT[0], b: -16000, simb: true },
  { n: 'Era Primitiva', a: -16000, b: -5000 },
  { n: 'Era dos Primeiros Homens', a: -5000, b: 0 },
  { n: 'Depois do Colapso', a: 0, b: ULTIMO_DATADO },
].filter(e => e.b > e.a);

// ---------- formatação ----------
const fmtN = n => Math.round(n).toLocaleString('pt-BR');
function fmtAno(t) {
  t = Math.round(t);
  if (t < -16000) return 'antes do tempo';
  if (t === -16000) return 'início da EP';
  if (t === -5000) return 'início da EPH';
  if (t < -5000) return `${fmtN(t + 16000)} EP`;
  if (t < 0) return `${fmtN(t + 5000)} EPH`;
  if (t === 0) return 'Colapso';
  return `${t} d.C.`;
}
function fmtPeriodo(x) {
  if (x.sem_data) return x.na_era ? 'sem data própria' : 'sem data (largura simbólica)';
  const c = x.aprox ? 'c. ' : '';
  if (x.fim_aberto) return `${c}${fmtAno(x.inicio)} em diante · em curso`;
  if (Math.round(x.fim) === Math.round(x.inicio)) return c + fmtAno(x.inicio);
  return `${c}${fmtAno(x.inicio)} a ${fmtAno(x.fim)}`;
}
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const AUTORIA = { dele: 'do autor', misto: 'autor + IA', ia: 'IA', jogador: 'de um jogador' };

// ---------- DOM ----------
const $ = s => document.querySelector(s);
const stage = $('#stage'), lanesEl = $('#lanes'), regua = $('#regua'), grade = $('#grade'), svg = $('#links');
const painel = $('#painel'), painelC = $('#painel-conteudo');
$('#versao').textContent = (MESTRE ? 'VERSÃO DO MESTRE (com restrito) · ' : '') + `dados de ${D.gerado} · `;
if (MESTRE) document.title = '[Mestre] ' + document.title;

const ctx = document.createElement('canvas').getContext('2d');
function largura(txt, font) { ctx.font = font; return ctx.measureText(txt).width; }
const FONT_EV = `12px ${getComputedStyle(document.body).fontFamily}`;

const visiveis = new Set(faixas.map(f => f.id));
const laneEls = new Map();
for (const f of faixas) {
  const el = document.createElement('div');
  el.className = 'lane';
  el.style.setProperty('--c', f.cor);
  el.innerHTML = `<div class="lane-nome">${esc(f.curto)}<small>${esc(f.nome !== f.curto ? f.nome : '')}</small></div>`;
  lanesEl.appendChild(el);
  laneEls.set(f.id, el);
  // filtro
  const chip = document.createElement('button');
  chip.className = 'chip'; chip.style.setProperty('--c', f.cor);
  chip.setAttribute('aria-pressed', 'true');
  chip.innerHTML = `<i></i>${esc(f.nome)}`;
  f.chip = chip;
  chip.onclick = () => {
    const on = !visiveis.has(f.id);
    on ? visiveis.add(f.id) : visiveis.delete(f.id);
    chip.setAttribute('aria-pressed', String(on));
    sujo = true; pedir();
  };
  $('#filtro').appendChild(chip);
}
for (const x of itens) {
  const el = document.createElement('div');
  const f = faixaPorId.get(x.faixa);
  el.style.setProperty('--c', f.cor);
  el.dataset.id = x.id;
  el.title = `${x.titulo} · ${fmtPeriodo(x)}`;
  if (x.tipo === 'b') {
    el.className = `it bl n${Math.min(x.nivel, 2)}` + (x.sem_data ? ' sd' : '') + (x.segredo ? ' seg' : '') + (x.restrito ? ' rest' : '') + (x.fim_aberto ? ' ab' : '');
    el.innerHTML = `<span>${esc(x.titulo)}</span>` + (x.fim_aberto ? '<em class="ec">em curso →</em>' : '');
    if (x.fim_aberto) {
      const fonte = x.nivel === 0 ? `13px ${getComputedStyle(document.body).fontFamily}` : `600 12px ${getComputedStyle(document.body).fontFamily}`;
      x.tw = largura(x.titulo + (x.segredo ? ' ✦' : ''), fonte) + 6;
      x.ew = largura('em curso →', `italic 11.5px ${getComputedStyle(document.body).fontFamily}`);
    }
  } else {
    el.className = 'it ev' + (x.sem_data ? ' sd' : '') + (x.multiversao ? ' mv' : '') + (x.restrito ? ' rest' : '');
    el.innerHTML = `<div class="mk"></div><div class="lb">${esc(x.titulo)}</div>`;
    x.lw = largura(x.titulo + (x.multiversao ? ' ⇄' : ''), FONT_EV);
  }
  x.el = el;
  laneEls.get(x.faixa).appendChild(el);
}

// ---------- vista ----------
let t0 = EXT[0], t1 = EXT[1];
let W = 0, G = 0; // largura da área de tempo e do rótulo das faixas
const historico = [];
function medir() {
  G = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gutter')) || 118;
  W = Math.max(50, stage.clientWidth - G);
}
const k = () => W / (t1 - t0);
const xDe = t => G + (t - t0) * k();
const tDe = x => t0 + (x - G) / k();
const SPAN_MIN = 2, SPAN_MAX = (EXT[1] - EXT[0]) * 1.3;
function limitar() {
  let s = t1 - t0;
  if (s < SPAN_MIN) { const c = (t0 + t1) / 2; t0 = c - SPAN_MIN / 2; t1 = c + SPAN_MIN / 2; s = SPAN_MIN; }
  if (s > SPAN_MAX) { const c = (t0 + t1) / 2; t0 = c - SPAN_MAX / 2; t1 = c + SPAN_MAX / 2; s = SPAN_MAX; }
  const folga = s * 0.4;
  if (t0 < EXT[0] - folga) { t0 = EXT[0] - folga; t1 = t0 + s; }
  if (t1 > EXT[1] + folga) { t1 = EXT[1] + folga; t0 = t1 - s; }
}
function zoomEm(xTela, fator) {
  const t = tDe(xTela);
  t0 = t - (t - t0) / fator; t1 = t + (t1 - t) / fator;
  limitar(); pedir();
}
function andar(dxPx) { const dt = dxPx / k(); t0 -= dt; t1 -= dt; limitar(); pedir(); }

let anim = null;
function irPara(a, b, guardar = true) {
  if (guardar) { historico.push([t0, t1]); $('#bt-voltar').disabled = false; }
  const s0 = [t0, t1], dur = 480, ini = performance.now();
  const c0 = (s0[0] + s0[1]) / 2, c1 = (a + b) / 2, l0 = Math.log(s0[1] - s0[0]), l1 = Math.log(b - a);
  cancelAnimationFrame(anim);
  const passo = now => {
    let p = Math.min(1, (now - ini) / dur); p = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    const s = Math.exp(l0 + (l1 - l0) * p), c = c0 + (c1 - c0) * p;
    t0 = c - s / 2; t1 = c + s / 2; limitar(); render();
    if (p < 1) anim = requestAnimationFrame(passo);
  };
  anim = requestAnimationFrame(passo);
}
// um período em curso é enquadrado até um pouco depois do último fato contado, não até o fim da linha
const fimVisto = x => x.fim_aberto ? (x.ultimo_fato ?? x.inicio) + Math.max(((x.ultimo_fato ?? x.inicio) - x.inicio) * 0.3, 10) : x.fim;
function enquadrar(x) {
  let a = x.inicio, b = fimVisto(x);
  const kids = filhos.get(x.id);
  if (kids) for (const c of kids) { a = Math.min(a, c.inicio); b = Math.max(b, fimVisto(c)); }
  let s = Math.max(b - a, 4), m = s * 0.1;
  irPara(a - m, b + m);
}

// ---------- layout (empilha por linhas; muda só com o zoom) ----------
let sujo = true, kLayout = 0, alturaTotal = 0;
const H_BL = [26, 24, 22], H_EV = 22;
function empilhar(lista, larg, maxLinhas) {
  const fins = [];
  const fora = [];
  for (const x of lista) {
    const [a, b] = larg(x);
    let r = fins.findIndex(f => f <= a);
    if (r === -1) { if (fins.length < maxLinhas) { r = fins.length; fins.push(0); } else { fora.push(x); continue; } }
    fins[r] = b; x.linha = r;
  }
  return { n: fins.length, fora };
}
function layout() {
  const kk = k();
  const px = t => (t - EXT[0]) * kk;
  const estreito = window.innerWidth < 700;
  let y = 0;
  for (const f of faixas) {
    const lane = laneEls.get(f.id);
    if (!visiveis.has(f.id)) { lane.style.display = 'none'; continue; }
    lane.style.display = '';
    let yy = 6;
    const doLane = itens.filter(x => x.faixa === f.id);
    for (let n = 0; n <= 3; n++) {
      const bl = doLane.filter(x => x.tipo === 'b' && Math.min(x.nivel, 3) === n).sort((a, b) => a.inicio - b.inicio);
      if (!bl.length) continue;
      const h = H_BL[Math.min(n, 2)];
      const r = empilhar(bl, x => [px(x.inicio), Math.max(px(x.fim), px(x.inicio) + 3) + 2], 99);
      for (const x of bl) { x.y = yy + x.linha * (h + 3); x.h = h; x.dot = false; }
      yy += r.n * (h + 3) + 3;
    }
    const ev = doLane.filter(x => x.tipo === 'e').sort((a, b) => a.inicio - b.inicio || a.fim - b.fim);
    if (ev.length) {
      const r = empilhar(ev, x => {
        const a = px(x.inicio), span = (x.fim - x.inicio) * kk >= 10;
        return [a - 5, Math.max(span ? px(x.fim) : a + 10, a + (span ? 6 : 15) + x.lw) + 8];
      }, estreito ? 4 : 6);
      for (const x of ev) if (!r.fora.includes(x)) { x.y = yy + x.linha * H_EV; x.h = H_EV; x.dot = false; }
      yy += r.n * H_EV;
      if (r.fora.length) { for (const x of r.fora) { x.y = yy; x.h = 18; x.dot = true; } yy += 18; }
    }
    const h = Math.max(yy + 8, 44);
    lane.style.top = y + 'px'; lane.style.height = h + 'px';
    f.y = y; f.h = h;
    y += h;
  }
  alturaTotal = y;
  lanesEl.style.height = y + 'px';
  kLayout = kk; sujo = false;
}

// ---------- desenho ----------
const PASSOS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000];
let selecionado = null, todasLig = false;
function render() {
  medir();
  if (sujo || Math.abs(k() - kLayout) / kLayout > 1e-9) layout();
  const kk = k();
  // régua: eras + marcas
  let html = `<div class="canto">${fmtN(t1 - t0)} anos<br>na tela</div><div class="eras">`;
  for (const e of ERAS) {
    const a = Math.max(xDe(e.a), G) - G, b = Math.min(xDe(e.b), G + W) - G;
    if (b - a < 2) continue;
    html += `<div class="era${e.simb ? ' simb' : ''}" data-era="${ERAS.indexOf(e)}" style="left:${a}px;width:${b - a}px">${esc(e.n)}</div>`;
  }
  html += '</div>';
  const passo = PASSOS.find(p => p * kk >= 78) || 20000;
  let grid = '';
  for (let t = Math.ceil(t0 / passo) * passo; t <= t1; t += passo) {
    if (t < -16000 || t > ULTIMO_DATADO + 0.5) continue;
    const x = xDe(t);
    if (x < G + 20) continue;
    html += `<div class="tick" style="left:${x}px">${fmtAno(t)}</div>`;
    grid += `<div class="gl" style="left:${x}px"></div>`;
  }
  regua.innerHTML = html;
  // áreas simbólicas e o Colapso
  for (const [a, b] of [[EXT[0] - 1e6, -16000]]) {
    const xa = Math.max(xDe(a), G), xb = Math.min(xDe(b), G + W);
    if (xb > xa) grid += `<div class="simb" style="left:${xa}px;width:${xb - xa}px"></div>`;
  }
  if (xDe(0) > G) grid += `<div class="colapso" style="left:${xDe(0)}px"></div>`;
  grade.innerHTML = grid;

  // itens
  const marcados = new Set();
  if (selecionado) { marcados.add(selecionado); (vizinhos.get(selecionado) || []).forEach(v => marcados.add(v.id)); }
  for (const x of itens) {
    const el = x.el;
    if (!visiveis.has(x.faixa)) { el.classList.add('off'); continue; }
    const a = xDe(x.inicio), b = xDe(x.fim);
    if (x.tipo === 'b') {
      const ca = Math.max(a, G - 3), cb = Math.min(Math.max(b, a + 3), G + W + 3);
      if (cb <= ca) { el.classList.add('off'); x.vis = false; continue; }
      el.classList.remove('off'); x.vis = true;
      el.style.transform = `translate(${ca}px,${x.y}px)`;
      el.style.width = (cb - ca) + 'px';
      x.ax = (ca + cb) / 2;
      if (x.fim_aberto) {
        // sólido até o último fato contado; o rótulo "em curso" vai logo depois do título
        const solido = Math.max(xDe(x.ultimo_fato ?? x.inicio) - ca, 24);
        el.style.setProperty('--solido', solido + 'px');
        const ec = el.lastChild, esq = Math.max(solido + 8, Math.min(x.tw, cb - ca) + 12);
        ec.style.left = esq + 'px';
        ec.style.display = esq + x.ew + 6 <= cb - ca ? '' : 'none';
      }
    } else {
      const span = (x.fim - x.inicio) * kk >= 10;
      const fimVis = Math.max(b, a + 10) + (x.dot ? 0 : x.lw + 16);
      if (fimVis < G - 5 || a > G + W + 5) { el.classList.add('off'); x.vis = false; continue; }
      el.classList.remove('off'); x.vis = true;
      el.classList.toggle('span', span);
      el.classList.toggle('dot', x.dot);
      el.style.transform = `translate(${span ? a : a - 5}px,${x.y + (x.dot ? 0 : 0)}px)`;
      el.firstChild.style.width = span ? (b - a) + 'px' : '';
      x.ax = span ? Math.max(G, a) + 6 : a;
    }
    el.classList.toggle('sel', x.id === selecionado);
    el.classList.toggle('achado', achados.has(x.id));
    el.classList.toggle('lig', marcados.has(x.id) && x.id !== selecionado);
  }
  desenharLigacoes();
}
function ancora(x) {
  const f = faixaPorId.get(x.faixa);
  const xx = x.vis ? x.ax : (xDe(x.inicio) < G ? G : G + W);
  return [xx, f.y + x.y + (x.h || 20) / 2];
}
function desenharLigacoes() {
  svg.setAttribute('width', G + W); svg.setAttribute('height', alturaTotal);
  let p = '';
  for (const l of D.ligacoes) {
    const a = porId.get(l.de), b = porId.get(l.para);
    if (!a || !b || !visiveis.has(a.faixa) || !visiveis.has(b.faixa)) continue;
    const forte = selecionado && (l.de === selecionado || l.para === selecionado);
    if (!forte && !todasLig) continue;
    if (!forte && !a.vis && !b.vis) continue;
    const [x1, y1] = ancora(a), [x2, y2] = ancora(b);
    const dy = (y2 - y1) * 0.5;
    p += `<path class="${forte ? '' : 'fraco'}" d="M${x1},${y1} C${x1},${y1 + dy} ${x2},${y2 - dy} ${x2},${y2}"/>`;
  }
  svg.innerHTML = p;
}
let pedido = 0;
function pedir() { if (!pedido) pedido = requestAnimationFrame(() => { pedido = 0; render(); }); }

// ---------- painel ----------
function linkItem(x) {
  return `<li><a href="#${esc(x.id)}" data-ir="${esc(x.id)}"><span class="d">${esc(x.sem_data ? 's/d' : (x.aprox ? 'c. ' : '') + fmtAno(x.inicio))}</span><span>${esc(x.titulo)}${x.tipo === 'b' ? ' ›' : ''}</span></a></li>`;
}
function abrir(id, { zoom = false } = {}) {
  const x = porId.get(id);
  if (!x) return;
  if (!visiveis.has(x.faixa)) { // a faixa estava escondida no filtro: mostra de novo
    visiveis.add(x.faixa); faixaPorId.get(x.faixa).chip.setAttribute('aria-pressed', 'true'); sujo = true; render();
  }
  selecionado = id;
  history.replaceState(null, '', '#' + id);
  const f = faixaPorId.get(x.faixa);
  // migalhas
  const cadeia = [];
  for (let p = porId.get(x.pai); p && cadeia.length < 6; p = porId.get(p.pai)) cadeia.unshift(p);
  let h = '';
  if (cadeia.length) h += `<div class="migalha">${cadeia.map(p => `<a href="#${esc(p.id)}" data-ir="${esc(p.id)}">${esc(p.titulo)}</a>`).join(' › ')}</div>`;
  h += `<h2>${esc(x.titulo)}</h2><div class="meta"><span class="faixa" style="--c:${f.cor}"><i></i>${esc(f.nome)}</span><span>${esc(fmtPeriodo(x))}</span>`;
  if (x.lugar && x.lugar !== '—') h += `<span>· ${esc(x.lugar)}</span>`;
  h += '</div>';
  if (x.data_texto && x.tipo === 'e') h += `<div class="meta">No texto: ${esc(x.data_texto)}</div>`;
  if (x.resumo) h += `<p>${esc(x.resumo)}</p>`;
  if (x.fim_aberto) h += `<div class="meta">Em curso: nenhum texto diz quando acaba.${x.ultimo_fato != null && x.ultimo_fato > x.inicio ? ` O último fato contado é de ${x.aprox ? 'c. ' : ''}${esc(fmtAno(x.ultimo_fato)).replace(/\.?$/, '.')}` : ''}</div>`;
  if (x.restrito) h += `<div class="segredo" style="border-color:#b0453b;color:#e99086">[RESTRITO] Só nesta versão do mestre.</div>`;
  if (x.segredo) h += `<div class="segredo">✦ ${esc(NOME_SEGREDO)}. Há mais nesta parte da história do que se conta aqui.</div>`;
  if (x.versoes && x.versoes.length > 1) {
    h += `<h3>Versões</h3><ul class="versoes">${x.versoes.map(v => `<li>${esc(v.data)}${v.fonte ? ` <small>(${esc(v.fonte)})</small>` : ''}</li>`).join('')}</ul>`;
  }
  const kids = filhos.get(x.id) || [];
  if (kids.length) h += `<h3>Dentro deste período (${kids.length})</h3><ul>${kids.map(linkItem).join('')}</ul>`;
  const viz = (vizinhos.get(x.id) || []).map(v => porId.get(v.id)).filter(Boolean);
  if (viz.length) h += `<h3>Ligado a</h3><ul>${viz.map(linkItem).join('')}</ul>`;
  if (x.nota) h += `<p style="font-size:13px;color:var(--texto2)">Nota: ${esc(x.nota)}</p>`;
  h += `<div class="fonte"><span class="selo ${x.autoria_cat || ''}">${esc(AUTORIA[x.autoria_cat] || x.autoria || '')}</span>`;
  if (x.fonte) h += ` Fonte: ${esc(x.fonte)}`;
  h += `<br>Resumo: rascunho da IA.</div>`;
  painelC.innerHTML = h;
  painel.hidden = false;
  document.body.classList.add('com-painel'); medir();
  painel.scrollTop = 0;
  if (zoom || x.tipo === 'b') enquadrar(x);
  else {
    // garante que o evento está na tela
    if (x.inicio < t0 || x.inicio > t1) { const s = t1 - t0; irPara(x.inicio - s / 2, x.inicio + s / 2); }
    else pedir();
  }
  rolarAte(x);
}
function rolarAte(x) {
  const f = faixaPorId.get(x.faixa);
  if (f.y == null) return;
  const yy = f.y + x.y + 52;
  if (yy < stage.scrollTop + 60 || yy > stage.scrollTop + stage.clientHeight - 40) stage.scrollTop = yy - stage.clientHeight / 3;
}
function fechar() { painel.hidden = true; document.body.classList.remove('com-painel'); selecionado = null; history.replaceState(null, '', location.pathname + location.search); pedir(); }
$('#painel-x').onclick = fechar;
painel.addEventListener('click', e => {
  const a = e.target.closest('[data-ir]');
  if (!a) return;
  e.preventDefault();
  abrir(a.dataset.ir, { zoom: true });
});

// ---------- botões ----------
$('#bt-tudo').onclick = () => irPara(EXT[0], EXT[1]);
$('#bt-voltar').onclick = () => {
  const v = historico.pop();
  if (v) irPara(v[0], v[1], false);
  $('#bt-voltar').disabled = !historico.length;
};
$('#bt-lig').onclick = e => { todasLig = !todasLig; e.currentTarget.setAttribute('aria-pressed', String(todasLig)); pedir(); };
const dica = $('#dica');
$('#bt-ajuda').onclick = () => { dica.hidden = !dica.hidden; };
$('#dica-ok').onclick = () => { dica.hidden = true; try { localStorage.setItem('ldt-dica', '1'); } catch {} };
try { if (!localStorage.getItem('ldt-dica')) dica.hidden = false; } catch { dica.hidden = false; }

// ---------- busca ----------
// Procura em título, resumo, lugar, data no texto e versões (e na nota, na versão do mestre),
// sem ligar para acento nem maiúscula; todas as palavras precisam aparecer.
let achados = new Set();
const busca = $('#busca'), buscaQ = $('#busca-q'), buscaRes = $('#busca-res'), buscaInfo = $('#busca-info');
const sem = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
for (const x of itens) {
  const campos = [x.titulo, x.resumo, x.lugar, x.data_texto, ...(x.versoes || []).map(v => v.data), MESTRE ? x.nota : ''];
  x.busca = sem(campos.join(' \n '));
  x.buscaTitulo = sem(x.titulo);
}
function destacar(txt, termos) {
  // marca os termos no texto original, achando as posições pela versão sem acento (mesmo comprimento por caractere)
  const base = String(txt ?? '');
  const chars = [...base], norm = chars.map(c => sem(c));
  const flat = norm.join('');
  const marca = new Array(chars.length).fill(false);
  const idx = []; let acc = 0; for (const n of norm) { idx.push(acc); acc += n.length; }
  for (const t of termos) {
    let p = flat.indexOf(t);
    while (p !== -1) {
      for (let i = 0; i < chars.length; i++) if (idx[i] + norm[i].length > p && idx[i] < p + t.length) marca[i] = true;
      p = flat.indexOf(t, p + t.length);
    }
  }
  let out = '', dentro = false;
  chars.forEach((c, i) => {
    if (marca[i] && !dentro) { out += '<mark>'; dentro = true; }
    if (!marca[i] && dentro) { out += '</mark>'; dentro = false; }
    out += esc(c);
  });
  return out + (dentro ? '</mark>' : '');
}
function trecho(x, termos) {
  // um pedaço do resumo (ou do lugar) em volta do primeiro termo achado fora do título
  for (const campo of [x.resumo, x.lugar, x.data_texto, MESTRE ? x.nota : '']) {
    if (!campo) continue;
    const n = sem(campo), t = termos.find(t => n.includes(t));
    if (!t) continue;
    const p = n.indexOf(t), a = Math.max(0, p - 50), b = Math.min(campo.length, p + t.length + 70);
    return (a > 0 ? '…' : '') + destacar(campo.slice(a, b), termos) + (b < campo.length ? '…' : '');
  }
  return '';
}
let ativo = -1, ultimaLista = [];
function buscar() {
  const termos = sem(buscaQ.value).split(/\s+/).filter(t => t.length >= 2);
  ativo = -1;
  if (!termos.length) {
    achados = new Set(); ultimaLista = [];
    buscaRes.innerHTML = ''; buscaInfo.textContent = buscaQ.value.trim() ? 'Digite pelo menos duas letras.' : '';
    pedir(); return;
  }
  const lista = itens.filter(x => termos.every(t => x.busca.includes(t)));
  // primeiro o que tem a palavra no título, depois por data
  lista.sort((a, b) => (termos.every(t => b.buscaTitulo.includes(t)) - termos.every(t => a.buscaTitulo.includes(t))) || a.inicio - b.inicio);
  achados = new Set(lista.map(x => x.id));
  ultimaLista = lista;
  buscaInfo.textContent = lista.length ? `${lista.length} ${lista.length === 1 ? 'resultado' : 'resultados'}${lista.length > 80 ? ' (mostrando 80)' : ''}` : 'Nada encontrado.';
  buscaRes.innerHTML = lista.slice(0, 80).map(x => {
    const f = faixaPorId.get(x.faixa), tr = termos.every(t => x.buscaTitulo.includes(t)) ? '' : trecho(x, termos);
    return `<li><a href="#${esc(x.id)}" data-busca="${esc(x.id)}"><div class="t" style="--c:${f.cor}"><i></i><span>${destacar(x.titulo, termos)}${x.tipo === 'b' ? ' ›' : ''}</span></div>`
      + `<div class="d">${esc(f.curto)} · ${esc(fmtPeriodo(x))}</div>${tr ? `<div class="x">${tr}</div>` : ''}</a></li>`;
  }).join('');
  pedir();
}
function abrirBusca() {
  busca.hidden = false; $('#bt-busca').setAttribute('aria-pressed', 'true');
  buscaQ.focus(); buscaQ.select();
}
function fecharBusca({ limpar = false } = {}) {
  busca.hidden = true; $('#bt-busca').setAttribute('aria-pressed', 'false');
  if (limpar) { buscaQ.value = ''; buscar(); }
}
$('#bt-busca').onclick = () => busca.hidden ? abrirBusca() : fecharBusca();
$('#busca-x').onclick = () => fecharBusca({ limpar: true });
buscaQ.addEventListener('input', buscar);
buscaQ.addEventListener('keydown', e => {
  const links = [...buscaRes.querySelectorAll('a')];
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    if (!links.length) return;
    ativo = (ativo + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
    links.forEach((l, i) => l.classList.toggle('ativo', i === ativo));
    links[ativo].scrollIntoView({ block: 'nearest' });
  } else if (e.key === 'Enter') {
    e.preventDefault();
    const l = links[Math.max(ativo, 0)];
    if (l) escolher(l.dataset.busca);
  } else if (e.key === 'Escape') {
    e.preventDefault(); e.stopPropagation(); fecharBusca();
  }
});
function escolher(id) {
  // no celular a busca cobre a tela: fecha (a palavra fica guardada para reabrir)
  if (window.innerWidth < 701) fecharBusca();
  abrir(id, { zoom: true });
}
buscaRes.addEventListener('click', e => {
  const a = e.target.closest('[data-busca]');
  if (!a) return;
  e.preventDefault();
  escolher(a.dataset.busca);
});
document.addEventListener('keydown', e => {
  if (e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) { e.preventDefault(); abrirBusca(); }
});
// os gestos da linha não devem roubar o toque e a roda dentro da caixa de busca
for (const ev of ['pointerdown', 'wheel', 'gesturestart']) busca.addEventListener(ev, e => e.stopPropagation(), { passive: true });

// ---------- gestos ----------
const ptrs = new Map();
let gesto = null, vel = 0, inercia = 0;
function xLocal(e) { return e.clientX - stage.getBoundingClientRect().left; }
stage.addEventListener('pointerdown', e => {
  if (e.button > 0) return;
  cancelAnimationFrame(inercia); cancelAnimationFrame(anim);
  try { stage.setPointerCapture(e.pointerId); } catch {}
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 1) {
    gesto = { x0: e.clientX, y0: e.clientY, lx: e.clientX, ly: e.clientY, tm: performance.now(), mov: false,
      alvo: e.target.closest('[data-id],[data-era]') };
    vel = 0;
  } else if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()];
    gesto = { pinca: true, d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, mov: true };
  }
});
stage.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId) || !gesto) return;
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (gesto.pinca && ptrs.size >= 2) {
    const [a, b] = [...ptrs.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
    const r = stage.getBoundingClientRect();
    if (gesto.d > 10) zoomEm(cx - r.left, d / gesto.d);
    andar(cx - gesto.cx);
    stage.scrollTop -= cy - gesto.cy;
    gesto.d = d; gesto.cx = cx; gesto.cy = cy;
    return;
  }
  const dx = e.clientX - gesto.lx, dy = e.clientY - gesto.ly;
  if (!gesto.mov && Math.hypot(e.clientX - gesto.x0, e.clientY - gesto.y0) > 6) { gesto.mov = true; stage.classList.add('arrastando'); }
  if (!gesto.mov) return;
  const agora = performance.now(), dt = Math.max(1, agora - gesto.tm);
  vel = 0.8 * (dx / dt) + 0.2 * vel;
  gesto.lx = e.clientX; gesto.ly = e.clientY; gesto.tm = agora;
  andar(dx);
  stage.scrollTop -= dy;
});
function soltar(e) {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.delete(e.pointerId);
  stage.classList.remove('arrastando');
  if (!gesto) return;
  if (gesto.pinca) { if (ptrs.size === 0) gesto = null; else { const [p] = ptrs.values(); gesto = { x0: p.x, y0: p.y, lx: p.x, ly: p.y, tm: performance.now(), mov: true }; } return; }
  if (e.type === 'pointerup' && !gesto.mov) {
    const a = gesto.alvo;
    if (a && a.dataset.id) abrir(a.dataset.id);
    else if (a && a.dataset.era) { const er = ERAS[+a.dataset.era]; irPara(er.a, er.b); }
  } else if (gesto.mov && Math.abs(vel) > 0.15 && performance.now() - gesto.tm < 80) {
    let v = vel * 16;
    const passo = () => { v *= 0.93; andar(v); if (Math.abs(v) > 0.5) inercia = requestAnimationFrame(passo); };
    inercia = requestAnimationFrame(passo);
  }
  gesto = null;
}
stage.addEventListener('pointerup', soltar);
stage.addEventListener('pointercancel', soltar);
stage.addEventListener('wheel', e => {
  e.preventDefault();
  cancelAnimationFrame(anim);
  const unidade = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
  const dx = e.deltaX * unidade, dy = e.deltaY * unidade;
  if (e.ctrlKey || e.metaKey) zoomEm(xLocal(e), Math.exp(-dy * 0.012));          // pinça do touchpad
  else if (Math.abs(dx) > Math.abs(dy)) andar(-dx);                               // rolagem lateral
  else if (e.shiftKey) andar(-dy);
  else if (e.altKey) stage.scrollTop += dy;                                       // alt+roda: sobe e desce as faixas
  else zoomEm(xLocal(e), Math.exp(-dy * 0.0022));                                 // roda do mouse: zoom
}, { passive: false });
// Safari (iPad com teclado/trackpad): gesto de pinça próprio
let escalaG = 1;
stage.addEventListener('gesturestart', e => { e.preventDefault(); escalaG = 1; });
stage.addEventListener('gesturechange', e => { e.preventDefault(); zoomEm(xLocal(e), e.scale / escalaG); escalaG = e.scale; });
stage.addEventListener('keydown', e => {
  const s = W * 0.15;
  if (e.key === 'ArrowLeft') andar(s);
  else if (e.key === 'ArrowRight') andar(-s);
  else if (e.key === '+' || e.key === '=') zoomEm(G + W / 2, 1.4);
  else if (e.key === '-' || e.key === '_') zoomEm(G + W / 2, 1 / 1.4);
  else if (e.key === 'Escape') fechar();
  else return;
  e.preventDefault();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !painel.hidden) fechar(); });
window.addEventListener('resize', () => { sujo = true; pedir(); });

// ---------- início ----------
medir(); render();
const inicial = decodeURIComponent(location.hash.slice(1));
window.addEventListener('hashchange', () => { const id = decodeURIComponent(location.hash.slice(1)); if (id && id !== selecionado && porId.has(id)) abrir(id, { zoom: true }); });
if (inicial && porId.has(inicial)) setTimeout(() => abrir(inicial, { zoom: true }), 50);
})();
