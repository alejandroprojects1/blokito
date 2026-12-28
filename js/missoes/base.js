// Ferramentas para criar missões: peças da mesa, regras prontas e atalhos de blocos. Tudo em centímetros; veja mundo.js.
import { graus } from '../mundo.js';
import { suaviza } from '../tapete.js';
import { J, fila, programa } from '../blocos.js';
export { graus, suaviza, J, fila, programa };
export const caixa = (x, y, a = 0, t = 15) => ({ tipo: 'caixa', x, y, w: t, h: t, a, alt: t * .8 });
export const cone = (x, y) => ({ tipo: 'cone', x, y, r: 3.4, alt: 10 }), lata = (x, y) => ({ tipo: 'lata', x, y, r: 3.6, alt: 11 }), bateria = (x, y) => ({ tipo: 'bateria', x, y, passa: true, fixo: true });
export const muro = (x, y, w, h = 4, a = 0) => ({ tipo: 'parede', x, y, w, h, a, fixo: true, alt: 11 }), casa = (x, y, a = 0, cor = 0) => ({ tipo: 'casa', x, y, w: 16, h: 14, a, fixo: true, alt: 16, cor });
export const perto = (m, x, y, r = 12) => Math.hypot(m.r.x - x, m.r.y - y) < r, parou = m => m.tParado > .4, bandeira = (x, y) => ({ tipo: 'bandeira', x, y, passa: true, fixo: true });
export const vence = m => { m.fim = { ok: true }; }, perde = (m, msg) => { m.fim = { ok: false, msg }; };
export const L = l => J('b_linha', { f: { LADO: l } }), D = (l = 'frente') => J('b_dist', { f: { LADO: l } }), C = c => J('b_cor', { f: { COR: c } }), menor = (a, n) => J('b_compara', { f: { OP: '<' }, i: { A: a, B: n } }), maior = (a, n) => J('b_compara', { f: { OP: '>' }, i: { A: a, B: n } });
export const andar = (n, d = 'frente') => J('b_andar', { f: { DIR: d }, i: { CM: n } }), virar = (d, n = 90) => J('b_virar', { f: { DIR: d }, i: { GR: n } }), motores = () => J('b_motores', { f: { DIR: 'frente' } }), curvar = d => J('b_curvar', { f: { DIR: d } }), parar = () => J('b_parar'), buzinar = () => J('b_buzina');
export const sempre = (...q) => J('b_sempre', q.length ? { i: { FAZ: q } } : {}), repete = (n, ...q) => J('b_repete', { i: { N: n, ...(q.length && { FAZ: q }) } }), ate = (c, ...q) => J('b_ate', { i: { SE: c, FAZ: q } }), se = (c, ...q) => J('b_se', { i: { SE: c, FAZ: q } }), senao = (c, a, b) => J('b_senao', { i: { SE: c, FAZ: a, NAO: b } });
export const segue = () => senao(L('esquerda'), [curvar('esquerda')], [senao(L('direita'), [curvar('direita')], [motores()])]);

// acompanha o carrinho ao longo de uma linha: devolve distância até ela e progresso (0 a 1)
export function trilho(P, fecha) {
  const n = P.length; return m => {
    const T = m.dados.trilho ||= { i: 0, total: 0, fora: 0 }, [sx, sy] = m.emMundo(13.1, 0); let melhor = 1e9, mi = T.i;
    for (let k = -14; k <= 26; k++) { let i = T.i + k; if (fecha) i = (i + n) % n; else if (i < 0 || i >= n) continue; const d = Math.hypot(P[i][0] - sx, P[i][1] - sy); if (d < melhor) { melhor = d; mi = i; } }
    let av = mi - T.i; if (fecha) { if (av > n / 2) av -= n; if (av < -n / 2) av += n; } T.total += av; T.i = mi; T.d = melhor; T.p = T.total / n; return T;
  };
}
export const saiuDaLinha = (m, T, dt, espera = 1.2) => { T.fora = T.d > 13 ? T.fora + dt : 0; if (T.fora > espera) perde(m, 'O Blokito perdeu a linha. O que ele faz quando um sensor vê o preto?'); };
export const tangente = P => Math.atan2(P[3][1] - P[0][1], P[3][0] - P[0][0]);

// labirinto: gera paredes a partir do caminho de casas de 40 cm
export const CEL = (i, j) => [-100 + 40 * i, -60 + 40 * j];
export function paredes(cam) {
  const ok = new Set(cam.slice(1).map((c, k) => [cam[k], c].map(String).sort().join('|'))), M = [], tem = new Set(cam.map(String));
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) for (const [a, b] of [[1, 0], [0, 1]]) { const p = [i, j], q = [i + a, j + b]; if (q[0] > 5 || q[1] > 3 || ok.has([p, q].map(String).sort().join('|')) || (!tem.has(String(p)) && !tem.has(String(q)))) continue; const [x, y] = CEL(...p); M.push(a ? { x: x + 20, y, w: 3, h: 43 } : { x, y: y + 20, w: 43, h: 3 }); }
  const J2 = []; for (const w of M.filter(w => w.h > w.w).sort((a, b) => a.x - b.x || a.y - b.y)) { const u = J2.at(-1); if (u && u.h > u.w && u.x === w.x && Math.abs(u.y + (u.h - 3) / 2 + 20 - w.y) < .1) { u.h += 40; u.y += 20; } else J2.push({ ...w }); }
  for (const w of M.filter(w => w.w > w.h).sort((a, b) => a.y - b.y || a.x - b.x)) { const u = J2.at(-1); if (u && u.w > u.h && u.y === w.y && Math.abs(u.x + (u.w - 3) / 2 + 20 - w.x) < .1) { u.w += 40; u.x += 20; } else J2.push({ ...w }); }
  return J2.map(w => muro(w.x, w.y, w.w, w.h));
}
export const LAB = [[0, 0], [1, 0], [2, 0], [2, 1], [1, 1], [0, 1], [0, 2], [0, 3], [1, 3], [2, 3], [3, 3], [3, 2], [3, 1], [3, 0], [4, 0], [5, 0], [5, 1], [5, 2], [5, 3]];
export function labirinto(vira) { const cam = LAB.map(([i, j]) => [i, vira ? 3 - j : j]), livre = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if (!cam.some(c => c[0] === i && c[1] === j)) livre.push(CEL(i, j)); return { cam, objetos: [...paredes(cam), ...livre.map(([x, y], k) => k % 2 ? caixa(x, y, .3 * k, 17) : cone(x + 4, y - 3))] }; }

// ---------- peças ----------
export const placa = (x, y, w, h, cor, x2 = {}) => ({ tipo: 'placa', x, y, w, h, cor, passa: true, fixo: true, ...x2 }), semaforo = (x, y, x2 = {}) => ({ tipo: 'semaforo', x, y, r: 2.6, fixo: true, cor: 'vermelho', ...x2 });
export const pato = (x, y, r = 3) => ({ tipo: 'pato', x, y, r, fixo: true }), bola = (x, y) => ({ tipo: 'bola', x, y, r: 4.2 }), pedra = (x, y, t = 15) => ({ tipo: 'pedra', x, y, w: t, h: t, fixo: true, alt: 10 });
export const enfeite = (tipo, x, y, x2 = {}) => ({ tipo, x, y, passa: true, fixo: true, ...x2 });   // peça que o carrinho atravessa e o sensor não vê

// ---------- regras ----------
export const passou = (m, x) => m.r.x + 13.6 > x;                                                        // o para-choque já passou de x?
export const reta = (P, passo = 4) => P.slice(1).flatMap((b, i) => { const a = P[i], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / passo)); return Array.from({ length: n }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }).concat([P.at(-1)]);
export const naoMexeu = m => !m.objetos.some(o => o.mexeu), semBater = m => !m.batidas, virgula = n => String(Math.round(n * 10) / 10).replace('.', ',');
export const embaralha = (L, s) => { L = [...L]; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(s() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };

// ---------- blocos ----------
export const farol = (l = true) => J('b_farol', { f: { LIGA: l ? 'sim' : 'nao' } }), luzes = c => J('b_led', { f: { COR: c } }), espera = n => J('b_espera', { i: { S: n } }), esperaAte = c => J('b_espera_ate', { i: { SE: c } }), veloz = n => J('b_velocidade', { i: { V: n } }), mostra = v => J('b_mostra', { i: { V: v } });
export const NOTAS = { do: '261.6', re: '293.7', mi: '329.6', fa: '349.2', sol: '392', la: '440', si: '493.9', do2: '523.3' }, nota = n => J('b_nota', { f: { NOTA: NOTAS[n] } });
export const nao = c => J('b_nao', { i: { A: c } }), e = (a, b) => J('b_logica', { f: { OP: 'e' }, i: { A: a, B: b } }), igual = (a, n) => J('b_compara', { f: { OP: '=' }, i: { A: a, B: n } }), conta = (a, op, b) => J('b_conta', { f: { OP: op }, i: { A: a, B: b } }), sorteia = (a, b) => J('b_sorteio', { i: { A: a, B: b } }), rodas = (E, D) => J('b_rodas', { i: { E, D } }), claridade = (l = 'meio') => J('b_claridade', { f: { LADO: l } });
export const V = id => J('variables_get', { f: { VAR: { id } } }), guarda = (id, v) => J('variables_set', { f: { VAR: { id } }, i: { VALUE: v } }), soma = (id, n) => J('math_change', { f: { VAR: { id } }, i: { DELTA: n } });
export const chama = (name, params = [], ...v) => J('procedures_callnoreturn', { x: { name, params }, i: Object.fromEntries(v.map((q, k) => ['ARG' + k, q])) });
export const funcao = (NAME, L, params, x = 400, y = 40) => ({ type: 'procedures_defnoreturn', x, y, fields: { NAME }, ...(params && { extraState: { params } }), inputs: { STACK: { block: fila(L) } } });
