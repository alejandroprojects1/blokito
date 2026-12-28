// Simulador do Blokito. Unidades: centímetros, segundos e radianos.
// x cresce para a direita e y para o fundo da mesa. Não depende da tela nem do 3D.
export const MESA = { L: 240, A: 160 };
export const CARRO = { frente: 13.6, tras: -12.6, meia: 9.2, bitola: 15, raioRoda: 3.72, vmax: 50, sensorX: 13.1, sensorY: 2.2, sonarX: 12.6, sonarY: 8 };
export const DT = 1 / 120;
export const COR_NOME = { vermelho: 'vermelho', amarelo: 'amarelo', verde: 'verde', azul: 'azul', preto: 'preto', branco: 'branco', nada: 'nenhuma' };
const ALCANCE = 200, ACEL = 130;
// placas que acendem no chão: a cor que o sensor lê em cima delas
const LUZ_CHAO = { vermelho: [229, 50, 45], amarelo: [255, 196, 0], verde: [23, 163, 74], azul: [23, 105, 232], branco: [251, 251, 248] };
export const graus = a => a * Math.PI / 180;
export function sorteador(s) { let a = (s * 2654435761) >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- geometria ----------
const eixos = o => { const c = Math.cos(o.a || 0), s = Math.sin(o.a || 0); return [[c, s], [-s, c]]; };
function mtv(A, B) {           // menor empurrão que tira a caixa A de dentro da caixa B
  const dx = A.x - B.x, dy = A.y - B.y, ea = eixos(A), eb = eixos(B); let menor = 1e9, nx = 0, ny = 0;
  for (const e of [...ea, ...eb]) {
    const ra = A.w / 2 * Math.abs(ea[0][0] * e[0] + ea[0][1] * e[1]) + A.h / 2 * Math.abs(ea[1][0] * e[0] + ea[1][1] * e[1]);
    const rb = B.w / 2 * Math.abs(eb[0][0] * e[0] + eb[0][1] * e[1]) + B.h / 2 * Math.abs(eb[1][0] * e[0] + eb[1][1] * e[1]);
    const d = dx * e[0] + dy * e[1], p = ra + rb - Math.abs(d); if (p <= 0) return null;
    if (p < menor) { menor = p; const s = d < 0 ? -1 : 1; nx = e[0] * s; ny = e[1] * s; }
  }
  return { nx, ny, p: menor };
}
function mtvCirculo(c, B) {    // empurrão que tira o círculo c de dentro da caixa B
  const [u, v] = eixos(B), dx = c.x - B.x, dy = c.y - B.y, lx = dx * u[0] + dy * u[1], ly = dx * v[0] + dy * v[1], hw = B.w / 2, hh = B.h / 2;
  let qx = Math.max(-hw, Math.min(hw, lx)), qy = Math.max(-hh, Math.min(hh, ly)), ex = lx - qx, ey = ly - qy, d = Math.hypot(ex, ey), p;
  if (d > 1e-6) { if (d >= c.r) return null; p = c.r - d; ex /= d; ey /= d; }
  else if (hw - Math.abs(lx) < hh - Math.abs(ly)) { ex = Math.sign(lx) || 1; ey = 0; p = hw - Math.abs(lx) + c.r; } else { ex = 0; ey = Math.sign(ly) || 1; p = hh - Math.abs(ly) + c.r; }
  return { nx: ex * u[0] + ey * v[0], ny: ex * u[1] + ey * v[1], p };
}
const inverte = m => m && { nx: -m.nx, ny: -m.ny, p: m.p };
function toque(A, B) {
  if (A.r && B.r) { const dx = A.x - B.x, dy = A.y - B.y, d = Math.hypot(dx, dy) || 1e-6, p = A.r + B.r - d; return p > 0 ? { nx: dx / d, ny: dy / d, p } : null; }
  if (A.r) return mtvCirculo(A, B); if (B.r) return inverte(mtvCirculo(B, A)); return mtv(A, B);
}
function raio(ox, oy, dx, dy, o) {
  if (o.r) { const fx = ox - o.x, fy = oy - o.y, b = fx * dx + fy * dy, c = fx * fx + fy * fy - o.r * o.r, q = b * b - c; if (q < 0) return 1e9; const t = -b - Math.sqrt(q); return t >= 0 ? t : c < 0 ? 0 : 1e9; }
  const [u, v] = eixos(o), px = ox - o.x, py = oy - o.y, lx = px * u[0] + py * u[1], ly = px * v[0] + py * v[1], ex = dx * u[0] + dy * u[1], ey = dx * v[0] + dy * v[1]; let a = -1e9, b = 1e9;
  for (const [p, e, h] of [[lx, ex, o.w / 2], [ly, ey, o.h / 2]]) { if (Math.abs(e) < 1e-9) { if (Math.abs(p) > h) return 1e9; continue; } let t1 = (-h - p) / e, t2 = (h - p) / e; if (t1 > t2) [t1, t2] = [t2, t1]; a = Math.max(a, t1); b = Math.min(b, t2); }
  return a <= b && b >= 0 ? Math.max(a, 0) : 1e9;
}

export function nomeCor([r, g, b]) {
  const M = Math.max(r, g, b), m = Math.min(r, g, b), v = M / 255, s = M ? (M - m) / M : 0;
  if (v < .28) return 'preto'; if (s < .24) return v > .72 ? 'branco' : 'nada';
  let h = M === r ? ((g - b) / (M - m)) * 60 : M === g ? 120 + ((b - r) / (M - m)) * 60 : 240 + ((r - g) / (M - m)) * 60; if (h < 0) h += 360;
  if (h < 24 || h > 330) return 'vermelho'; if (h < 72) return 'amarelo'; if (h < 172) return 'verde'; if (h < 262) return 'azul'; return 'nada';
}

export class Mundo {
  constructor({ inicio = { x: 0, y: 0, a: 0 }, objetos = [], chao = null, regra = null, semente = 1 } = {}) {
    this.chao = chao || (() => [90, 102, 112]); this.sorte = sorteador(semente); this.regra = regra;
    this.r = { x: inicio.x, y: inicio.y, a: inicio.a || 0 };
    this.vE = this.vD = this.alvoE = this.alvoD = 0; this.giroE = this.giroD = 0; this.vel = 50; this.cmd = null;
    this.objetos = objetos.map((o, i) => ({ id: i, a: 0, ...o })); this.t = 0; this.crono = 0; this.tBateu = -9; this.batidas = 0; this.andou = 0; this.baterias = 0;
    this.pisos = this.objetos.filter(o => o.tipo === 'placa'); this.bolas = this.objetos.filter(o => o.tipo === 'bola'); this.acabou = false;   // acabou: o programa chegou ao último bloco
    this.farol = false; this.led = null; this.tela = null; this.eventos = []; this.fim = null; this.tParado = 0; this.tImovel = 0; this.trava = 0; this.usou = {}; this.dados = {};
    this.muros = [[MESA.L / 2 + 5, 0, 10, MESA.A + 20], [-MESA.L / 2 - 5, 0, 10, MESA.A + 20], [0, MESA.A / 2 + 5, MESA.L + 20, 10], [0, -MESA.A / 2 - 5, MESA.L + 20, 10]].map(([x, y, w, h]) => ({ x, y, w, h, a: 0, fixo: true, muro: true, tipo: 'muro' }));
  }
  // ---------- comandos ----------
  emCm(v) { return Math.max(-100, Math.min(100, v)) / 100 * CARRO.vmax; }
  andar(cm) { const s = Math.sign(cm) || 1; this.cmd = { tipo: 'andar', resta: Math.abs(cm), s, v: 0 }; this.motores(0, 0); }
  virar(gr) { this.cmd = { tipo: 'virar', resta: Math.abs(graus(gr)), s: Math.sign(gr) || 1, v: 0 }; this.motores(0, 0); }   // + esquerda, − direita
  motores(e, d) { this.alvoE = this.emCm(e); this.alvoD = this.emCm(d); }
  parar() { this.cmd = null; this.alvoE = this.alvoD = this.vE = this.vD = 0; }
  // ---------- sensores ----------
  solidos() { return [...this.muros, ...this.objetos.filter(o => !o.sumiu && !o.passa && !(o.tipo === 'cancela' && o.aberta > .6))]; }
  emMundo(lx, ly) { const c = Math.cos(this.r.a), s = Math.sin(this.r.a); return [this.r.x + lx * c - ly * s, this.r.y + lx * s + ly * c]; }
  distancia(onde = 'frente') {
    const [lx, ly, da] = onde === 'frente' ? [CARRO.sonarX, 0, 0] : onde === 'esquerda' ? [0, CARRO.sonarY, Math.PI / 2] : [0, -CARRO.sonarY, -Math.PI / 2];
    const [ox, oy] = this.emMundo(lx, ly), S = this.solidos(); let d = ALCANCE;
    for (const k of [-9, -4.5, 0, 4.5, 9]) { const a = this.r.a + da + graus(k), dx = Math.cos(a), dy = Math.sin(a); for (const o of S) { const t = raio(ox, oy, dx, dy, o); if (t < d) d = t; } }
    return Math.round(d * 10) / 10;
  }
  piso(x, y) { for (const o of this.pisos) if (LUZ_CHAO[o.cor] && Math.abs(x - o.x) < o.w / 2 && Math.abs(y - o.y) < o.h / 2) return LUZ_CHAO[o.cor]; return this.chao(x, y); }
  amostra(ly, raio = .5) {
    let R = 0, G = 0, B = 0; for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const [x, y] = this.emMundo(CARRO.sensorX + i * raio, ly + j * raio), c = this.piso(x, y); R += c[0]; G += c[1]; B += c[2]; }
    return [R / 5, G / 5, B / 5];
  }
  lado(l) { return l === 'esquerda' ? CARRO.sensorY : l === 'direita' ? -CARRO.sensorY : 0; }
  cor(l = 'meio') { return nomeCor(this.amostra(this.lado(l))); }
  linha(l = 'meio') { return this.cor(l) === 'preto'; }
  claridade(l = 'meio') { const [r, g, b] = this.amostra(this.lado(l), .9); return Math.round((.3 * r + .59 * g + .11 * b) / 2.55); }
  bateu() { return this.t - this.tBateu < .25; }
  velocidade() { return Math.abs(this.vE) + Math.abs(this.vD); }
  // ---------- passo ----------
  corpo() { const m = (CARRO.frente + CARRO.tras) / 2, [x, y] = this.emMundo(m, 0); return { x, y, a: this.r.a, w: CARRO.frente - CARRO.tras, h: CARRO.meia * 2 }; }
  passo(dt = DT) {
    const r = this.r, c = this.cmd; this.t += dt; this.crono += dt; const ax = r.x, ay = r.y, aa = r.a; let ds = 0, da = 0;
    if (c) {
      const giro = c.tipo === 'virar', braco = CARRO.bitola / 2, lim = this.emCm(Math.max(8, Math.abs(this.vel))) * (giro ? .55 : 1), resta = giro ? c.resta * braco : c.resta;
      c.v = Math.min(lim, c.v + ACEL * dt, Math.sqrt(2 * ACEL * resta) + .4); const p = Math.min(c.v * dt, resta);
      if (giro) { da = p / braco * c.s; c.resta -= p / braco; this.vE = -c.v * c.s; this.vD = c.v * c.s; } else { ds = p * c.s; c.resta -= p; this.vE = this.vD = c.v * c.s; }
      if (c.resta <= 1e-6) { this.cmd = null; this.vE = this.vD = 0; }
    } else {
      const k = Math.min(1, dt / .06); this.vE += (this.alvoE - this.vE) * k; this.vD += (this.alvoD - this.vD) * k; if (!this.alvoE && Math.abs(this.vE) < .05) this.vE = 0; if (!this.alvoD && Math.abs(this.vD) < .05) this.vD = 0;
      ds = (this.vE + this.vD) / 2 * dt; da = (this.vD - this.vE) / CARRO.bitola * dt;
    }
    r.a += da / 2; r.x += Math.cos(r.a) * ds; r.y += Math.sin(r.a) * ds; r.a += da / 2;
    this.giroE += this.vE * dt / CARRO.raioRoda; this.giroD += this.vD * dt / CARRO.raioRoda;
    for (const o of this.bolas) { o.x0 = o.x; o.y0 = o.y; o.x += (o.vx || 0) * dt; o.y += (o.vy || 0) * dt; }
    this.colisoes();
    for (const o of this.bolas) { const k = Math.exp(-.55 * dt) / dt; o.vx = (o.x - o.x0) * k; o.vy = (o.y - o.y0) * k; if (Math.hypot(o.vx, o.vy) < .6) o.vx = o.vy = 0; }   // a bola continua rolando depois do empurrão
    const real = Math.hypot(r.x - ax, r.y - ay); this.andou += real; this.tImovel = real < Math.abs(ds) * .12 + 5e-4 && Math.abs(r.a - aa) < 1e-4 ? this.tImovel + dt : 0;   // empurrando a parede sem sair do lugar
    if (c && c.tipo === 'andar' && Math.abs(ds) > 1e-4) { this.trava = real < Math.abs(ds) * .35 ? this.trava + dt : 0; if (this.trava > .5) { this.trava = 0; this.parar(); this.eventos.push({ t: 'preso' }); } }
    this.tParado = this.velocidade() < .1 && !this.cmd ? this.tParado + dt : 0;
    for (const o of this.objetos) {
      if (o.tipo === 'bateria' && !o.sumiu) { const b = this.corpo(); if (toque({ x: o.x, y: o.y, r: 3 }, b)) { o.sumiu = true; this.baterias++; this.eventos.push({ t: 'bateria', o }); } }
      if (o.tipo === 'cancela') { const q = o.abrir ? 1 : 0; o.aberta = (o.aberta || 0) + Math.sign(q - (o.aberta || 0)) * Math.min(Math.abs(q - (o.aberta || 0)), dt * 1.4); }
    }
    if (this.regra && !this.fim) this.regra(this, dt);
  }
  colisoes() {
    const S = this.solidos(), moveis = S.filter(o => !o.fixo); let bateu = false;
    for (let it = 0; it < 4; it++) {
      let mexeu = false;
      for (const o of S) {
        const b = this.corpo(), m = toque(b, o); if (!m) continue; mexeu = true;
        if (o.fixo) { this.r.x += m.nx * m.p; this.r.y += m.ny * m.p; bateu = true; }
        else {
          o.x -= m.nx * m.p; o.y -= m.ny * m.p; o.mexeu = true;
          if (!o.r) { const lx = b.x - o.x, ly = b.y - o.y, fora = lx * -m.ny + ly * m.nx; o.a += Math.max(-.02, Math.min(.02, fora * m.p * .012)); }
          else o.giro = (o.giro || 0) + m.p / o.r;
        }
      }
      for (const o of moveis) for (const q of S) {
        if (q === o) continue; const m = toque(o, q); if (!m) continue; mexeu = true;
        if (q.fixo) { o.x += m.nx * m.p; o.y += m.ny * m.p; } else { o.x += m.nx * m.p / 2; o.y += m.ny * m.p / 2; q.x -= m.nx * m.p / 2; q.y -= m.ny * m.p / 2; q.mexeu = true; }
      }
      if (!mexeu) break;
      if (it === 3) for (const o of moveis) { const m = toque(this.corpo(), o); if (m) { this.r.x += m.nx * m.p; this.r.y += m.ny * m.p; bateu = true; } }   // objeto preso contra a parede segura o carro
    }
    if (bateu) { if (this.t - this.tBateu > .4) { this.batidas++; this.eventos.push({ t: 'batida' }); } this.tBateu = this.t; }
  }
}
