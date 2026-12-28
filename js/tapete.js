// Desenha o tapete da arena em duas camadas: a bonita (textura 3D) e a do sensor (o que o carrinho lê).
import { MESA } from './mundo.js';
export const TINTA = { vermelho: '#e5322d', amarelo: '#ffc400', verde: '#17a34a', azul: '#1769e8', preto: '#0d0f12', branco: '#fbfbf8' };
if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r = 0) { r = Math.min(r, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };   // navegadores antigos
const FUNDO = '#58666f', SENSOR = '#5a6670';
export function suaviza(P, fecha = false, n = 14) {      // Catmull-Rom → polilinha
  const q = [], N = P.length, g = i => fecha ? P[(i + N) % N] : P[Math.max(0, Math.min(N - 1, i))];
  for (let i = 0; i < (fecha ? N : N - 1); i++) for (let k = 0; k < n; k++) {
    const t = k / n, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    q.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)));
  }
  if (!fecha) q.push(P[N - 1]); return q;
}
class Pincel {
  constructor(cv, S, sensor) { this.c = cv.getContext('2d', { willReadFrequently: sensor }); this.S = S; this.sensor = sensor; this.c.setTransform(S, 0, 0, -S, cv.width / 2, cv.height / 2); this.c.lineJoin = this.c.lineCap = 'round'; }
  caminho(P, fecha) { const c = this.c; c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); if (fecha) c.closePath(); }
  texto(t, x, y, tam, cor, { a = 0, f = "'Red Hat Display'", peso = 800, alinha = 'center', op = 1 } = {}) {
    if (this.sensor) return; const c = this.c; c.save(); c.translate(x, y); c.rotate(a); c.scale(1, -1); c.globalAlpha = op; c.font = `${peso} ${tam}px ${f}, sans-serif`; c.textAlign = alinha; c.textBaseline = 'middle'; c.fillStyle = cor; c.fillText(t, 0, 0); c.restore();
  }
  base(medida = '1 quadrado = 10 cm') {
    const c = this.c, L = MESA.L / 2, A = MESA.A / 2; c.fillStyle = this.sensor ? SENSOR : FUNDO; c.fillRect(-L - 2, -A - 2, MESA.L + 4, MESA.A + 4); if (this.sensor) return;
    const g = c.createRadialGradient(0, 0, 20, 0, 0, 150); g.addColorStop(0, 'rgba(255,255,255,.07)'); g.addColorStop(1, 'rgba(8,16,28,.16)'); c.fillStyle = g; c.fillRect(-L, -A, MESA.L, MESA.A);
    for (let x = -110; x <= 110; x += 5) this.reta(x, -A + 5, x, A - 5, x % 20 ? (x % 10 ? .035 : .1) : .2, x % 20 ? .12 : .18);
    for (let y = -75; y <= 75; y += 5) this.reta(-L + 5, y, L - 5, y, y % 20 ? (y % 10 ? .035 : .1) : .2, y % 20 ? .12 : .18);
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = .3; c.beginPath(); c.roundRect(-L + 5, -A + 5, MESA.L - 10, MESA.A - 10, 1.5); c.stroke();
    for (let x = -115; x <= 115; x++) { const k = (x + 115) % 10 === 0 ? 1.7 : (x + 115) % 5 === 0 ? 1.2 : .7; this.reta(x, -A + 5, x, -A + 5 - k, .6, .1); this.reta(x, A - 5, x, A - 5 + k, .6, .1); if ((x + 115) % 10 === 0 && x > -115 && x < 115) { this.texto(x + 115, x, -A + 2.1, 1.7, '#fff', { op: .75, peso: 600 }); this.texto(x + 115, x, A - 2.1, 1.7, '#fff', { op: .75, peso: 600 }); } }
    for (let y = -75; y <= 75; y++) { const k = (y + 75) % 10 === 0 ? 1.7 : (y + 75) % 5 === 0 ? 1.2 : .7; this.reta(-L + 5, y, -L + 5 - k, y, .6, .1); this.reta(L - 5, y, L - 5 + k, y, .6, .1); if ((y + 75) % 10 === 0 && y > -75 && y < 75) { this.texto(y + 75, -L + 2, y, 1.7, '#fff', { op: .75, peso: 600, a: Math.PI / 2 }); this.texto(y + 75, L - 2, y, 1.7, '#fff', { op: .75, peso: 600, a: Math.PI / 2 }); } }
    this.texto('BLOKITO', L - 7, -A + 8.6, 4.6, '#fff', { f: "'Russo One'", peso: 400, alinha: 'right', op: .5 }); this.texto(medida, -L + 7, -A + 8, 2.3, '#fff', { alinha: 'left', peso: 600, op: .55 });
  }
  reta(x0, y0, x1, y1, op, w) { const c = this.c; c.strokeStyle = `rgba(255,255,255,${op})`; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  moldura() {                    // sombra suave junto às bordas de madeira
    if (this.sensor) return; const c = this.c, L = MESA.L / 2, A = MESA.A / 2, w = 9;
    for (const [x0, y0, x1, y1, r] of [[-L, 0, -L + w, 0, [-L, -A, w, MESA.A]], [L, 0, L - w, 0, [L - w, -A, w, MESA.A]], [0, -A, 0, -A + w, [-L, -A, MESA.L, w]], [0, A, 0, A - w, [-L, A - w, MESA.L, w]]]) { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(6,10,16,.5)'); g.addColorStop(.35, 'rgba(6,10,16,.16)'); g.addColorStop(1, 'rgba(6,10,16,0)'); c.fillStyle = g; c.fillRect(...r); }
  }
  rua(P, { fecha = false, w = 26 } = {}) {      // caminho impresso, só decorativo
    if (this.sensor) return; const c = this.c; c.save(); c.lineJoin = 'round'; this.caminho(P, fecha); c.strokeStyle = '#f5f7f4'; c.lineWidth = w; c.stroke(); c.strokeStyle = '#37424b'; c.lineWidth = w - 1.4; c.stroke();
    c.setLineDash([5, 5]); c.lineCap = 'butt'; c.strokeStyle = 'rgba(255,214,79,.9)'; c.lineWidth = .8; c.stroke(); c.restore();
  }
  pista(P, { fecha = false } = {}) {            // linha preta sobre faixa branca
    const c = this.c; c.save(); this.caminho(P, fecha); c.strokeStyle = TINTA.branco; c.lineWidth = 9.5; c.stroke(); c.strokeStyle = TINTA.preto; c.lineWidth = 2.6; c.stroke(); c.restore();
  }
  risca(P) { const c = this.c; c.save(); this.caminho(P); c.strokeStyle = TINTA.preto; c.lineWidth = 2.6; c.stroke(); c.restore(); }      // só o preto: emenda as linhas de um cruzamento
  faixa(x, y, w, h, cor, a = 0) { const c = this.c; c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = TINTA[cor]; c.fillRect(-w / 2, -h / 2, w, h); c.restore(); }
  vaga(x, y, { a = 0, w = 34, h = 26, cor = '#ffc400', t = 'P' } = {}) {
    if (this.sensor) return; const c = this.c; c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = 'rgba(20,28,36,.55)'; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 3); c.fill(); c.save(); c.clip();
    c.fillStyle = cor; for (let k = -w; k < w * 1.6; k += 6) { for (const s of [-1, 1]) { c.save(); c.beginPath(); c.rect(-w / 2, s > 0 ? h / 2 - 2.4 : -h / 2, w, 2.4); c.clip(); c.beginPath(); c.moveTo(k - w / 2, -h / 2); c.lineTo(k - w / 2 + 3, -h / 2); c.lineTo(k - w / 2 + 3 - h * .5, h / 2); c.lineTo(k - w / 2 - h * .5, h / 2); c.fill(); c.restore(); } } c.restore();
    c.strokeStyle = cor; c.lineWidth = .7; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 3); c.stroke(); c.restore(); this.texto(t, x, y, 13, cor, { a: a - Math.PI / 2 * 0, op: .9, f: "'Russo One'", peso: 400 });
  }
  partida(x, y, a = 0) {
    if (this.sensor) return; const c = this.c; c.save(); c.translate(x, y); c.rotate(a); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = .6; c.setLineDash([2.4, 1.6]); c.beginPath(); c.roundRect(-15.5, -11.5, 32, 23, 3); c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(255,255,255,.75)'; for (const k of [0, 3.6]) { c.beginPath(); c.moveTo(19 + k, 2.6); c.lineTo(21.2 + k, 0); c.lineTo(19 + k, -2.6); c.lineTo(20.2 + k, -2.6); c.lineTo(22.4 + k, 0); c.lineTo(20.2 + k, 2.6); c.fill(); } c.restore();
  }
  chegada(x, y, a = 0, w = 10, h = 26) {        // faixa quadriculada decorativa
    if (this.sensor) return; const c = this.c, q = 2.6; c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.rect(-w / 2, -h / 2, w, h); c.clip(); c.fillStyle = '#fff'; c.fillRect(-w / 2, -h / 2, w, h); c.fillStyle = '#14181d'; for (let i = 0; i * q < w; i++) for (let j = 0; j * q < h; j++) if ((i + j) % 2) c.fillRect(-w / 2 + i * q, -h / 2 + j * q, q, q); c.restore();
  }
  anel(x, y, r, w = 3) { const c = this.c; if (!this.sensor) { c.fillStyle = 'rgba(255,255,255,.10)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } c.strokeStyle = TINTA.branco; c.lineWidth = w + 3; c.beginPath(); c.arc(x, y, r + w / 2, 0, 7); c.stroke(); c.strokeStyle = TINTA.preto; c.lineWidth = w; c.beginPath(); c.arc(x, y, r + w / 2, 0, 7); c.stroke(); }
  // só decoração: o sensor não vê
  guia(P, { fecha = false, cor = 'rgba(255,255,255,.7)', w = 1, traco = [4, 3] } = {}) { if (this.sensor) return; const c = this.c; c.save(); c.lineCap = 'butt'; c.setLineDash(traco); this.caminho(P, fecha); c.strokeStyle = cor; c.lineWidth = w; c.stroke(); c.restore(); }
  chapa(x, y, w, h, cor, { a = 0, r = 3, borda } = {}) { if (this.sensor) return; const c = this.c; c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = cor; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, r); c.fill(); if (borda) { c.strokeStyle = borda; c.lineWidth = .7; c.stroke(); } c.restore(); }
  disco(x, y, r, cor, borda) { if (this.sensor) return; const c = this.c; c.save(); c.fillStyle = cor; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); if (borda) { c.strokeStyle = borda; c.lineWidth = .8; c.stroke(); } c.restore(); }
  zebra(x, y, w = 20, h = 26, a = 0) { if (this.sensor) return; const c = this.c; c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#f5f7f4'; for (let k = -h / 2 + 1.6; k < h / 2 - 1; k += 4.6) c.fillRect(-w / 2, k, w, 2.6); c.restore(); }
  petala(P, cor) { if (this.sensor) return; const c = this.c; c.save(); this.caminho(P, true); c.globalAlpha = .55; c.fillStyle = cor; c.fill(); c.globalAlpha = 1; c.strokeStyle = '#fff'; c.lineWidth = .8; c.setLineDash([3, 2]); c.stroke(); c.restore(); }
  risco(x, y, t, cor) { if (this.sensor) return; const c = this.c; c.save(); c.strokeStyle = cor; c.lineWidth = 3.4; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x - t, y - t * s); c.lineTo(x + t, y + t * s); c.stroke(); } c.restore(); }      // o X do mapa
  seta(x, y, a, cor = 'rgba(255,255,255,.8)', t = 1) { if (this.sensor) return; const c = this.c; c.save(); c.translate(x, y); c.rotate(a); c.scale(t, t); c.fillStyle = cor; c.beginPath(); for (const [i, p] of [[-5, 1.2], [1, 1.2], [1, 3.6], [6, 0], [1, -3.6], [1, -1.2], [-5, -1.2]].entries()) i ? c.lineTo(...p) : c.moveTo(...p); c.fill(); c.restore(); }
  dobra(x, y, a, lado, cor = '#fff') {           // seta de curva impressa sobre uma faixa colorida
    if (this.sensor) return; const c = this.c, s = lado === 'esquerda' ? 1 : -1; c.save(); c.translate(x, y); c.rotate(a); c.scale(1, s); c.strokeStyle = c.fillStyle = cor; c.lineWidth = 1.5; c.lineCap = 'butt'; c.beginPath(); c.moveTo(-3, -3.6); c.lineTo(-.6, -3.6); c.quadraticCurveTo(1, -3.6, 1, -1.6); c.lineTo(1, 1.4); c.stroke(); c.beginPath(); c.moveTo(-1.5, 1); c.lineTo(3.5, 1); c.lineTo(1, 4.6); c.fill(); c.restore();
  }
  limpo() {                     // a mesa sem nenhum desenho, usada pela borracha
    if (!this.padrao) { const k = document.createElement('canvas'); k.width = this.c.canvas.width; k.height = this.c.canvas.height; new Pincel(k, this.S, false).base(); this.padrao = this.c.createPattern(k, 'no-repeat'); this.padrao.setTransform(new DOMMatrix([1 / this.S, 0, 0, -1 / this.S, -MESA.L / 2, MESA.A / 2])); } return this.padrao;
  }
  traco(T) {                    // traço livre do modo livre: {cor, w, P}
    const c = this.c; c.save(); if (T.P.length < 2) T = { ...T, P: [T.P[0], [T.P[0][0] + .01, T.P[0][1]]] }; this.caminho(T.P);
    if (T.cor === 'borracha') { c.strokeStyle = this.sensor ? SENSOR : this.limpo(); c.lineWidth = T.w; c.stroke(); } else { c.strokeStyle = TINTA[T.cor]; c.lineWidth = T.w; c.stroke(); } c.restore();
  }
}
export class Tapete {
  constructor(S = 14) {
    this.S = S; this.cv = document.createElement('canvas'); this.cv.width = MESA.L * S; this.cv.height = MESA.A * S; this.s = 5; this.cs = document.createElement('canvas'); this.cs.width = MESA.L * this.s; this.cs.height = MESA.A * this.s;
    this.bonito = new Pincel(this.cv, S, false); this.sensor = new Pincel(this.cs, this.s, true); this.tracos = []; this.versao = 0;
  }
  desenha(fn, tracos = [], medida) {
    this.fn = fn; this.tracos = tracos; for (const p of [this.bonito, this.sensor]) { p.c.globalAlpha = 1; p.base(medida); if (fn) fn(p); this.pintaTracos(p); p.moldura(); } this.le();
  }
  pintaTracos(p) { const G = [[]]; for (const T of this.tracos) T.cor === 'borracha' ? G.push([T], []) : G.at(-1).push(T); for (const g of G) { for (const T of g) if (T.cor === 'preto' && T.w < 5) p.traco({ ...T, cor: 'branco', w: T.w + 7 }); for (const T of g) p.traco(T); } }
  le() { this.px = this.sensor.c.getImageData(0, 0, this.cs.width, this.cs.height).data; this.versao++; }
  cor = (x, y) => { const i = Math.floor((x + MESA.L / 2) * this.s), j = Math.floor((MESA.A / 2 - y) * this.s); if (i < 0 || j < 0 || i >= this.cs.width || j >= this.cs.height) return [90, 102, 112]; const k = (j * this.cs.width + i) * 4; return [this.px[k], this.px[k + 1], this.px[k + 2]]; };
}
