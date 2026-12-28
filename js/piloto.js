// Modo Piloto: o aluno lê o programa e dirige com as setas. Aqui fica o motor, sem tela:
// executa a fase uma vez "de cabeça" e guarda, em ordem, a tecla que cada bloco pede e o porquê.
import { Mundo, sorteador } from './mundo.js';
import { Programa } from './interprete.js';
export const CASA = 30, COLUNAS = 7, LINHAS = 5;                                             // a mesa vira um tabuleiro de 7 por 5 quadrados de 30 cm
export const casa = (i, j) => [-90 + CASA * i, -60 + CASA * j];
const COS = [1, 0, -1, 0], SEN = [0, 1, 0, -1], quarto = q => ((q % 4) + 4) % 4, LIMITE = 300;

// ---------- a mesa da fase ----------
export function mesa(f, enfeites = []) {
  const [i, j, q = 0] = f.inicio, [x, y] = casa(i, j), chao = Object.entries(f.cores || {}).flatMap(([cor, L]) => L.map(([a, b]) => [...casa(a, b), cor]));
  return { inicio: { x, y, a: q * Math.PI / 2 }, objetos: [...(f.caixas || []).map(([a, b], k) => { const [X, Y] = casa(a, b); return { tipo: 'caixa', x: X, y: Y, w: 16, h: 16, a: 0, alt: 13, fixo: true, id: k }; }), ...enfeites],
    desenho: p => {
      for (let a = 0; a < COLUNAS; a++) for (let b = 0; b < LINHAS; b++) p.chapa(...casa(a, b), 28, 28, (a + b) % 2 ? 'rgba(255,255,255,.1)' : 'rgba(255,255,255,.16)', { r: 4, borda: 'rgba(255,255,255,.34)' });
      for (const [X, Y, cor] of chao) { p.faixa(X, Y, 28, 28, cor); p.chapa(X, Y, 25, 25, 'rgba(255,255,255,0)', { r: 3, borda: cor === 'branco' ? 'rgba(20,28,36,.35)' : 'rgba(255,255,255,.55)' }); } p.partida(x, y, q * Math.PI / 2);
    } };
}
// cones e latas em quadrados por onde a fase não passa. Fases com sensor de distância ficam só com as próprias caixas.
export function enfeita(f, passos) {
  if (JSON.stringify(f.programa).includes('b_dist')) return []; const usado = new Set([f.inicio, ...(f.caixas || []), ...Object.values(f.cores || {}).flat()].map(c => c[0] + ',' + c[1])); for (const p of passos) usado.add(p.casa.join());
  const livre = []; for (let a = 0; a < COLUNAS; a++) for (let b = 0; b < LINHAS; b++) if (!usado.has(a + ',' + b)) livre.push([a, b]); const s = sorteador(f.id.length * 31 + f.id.charCodeAt(0) + f.id.charCodeAt(1)), L = [];
  while (livre.length && L.length < 5) { const [a, b] = livre.splice(Math.floor(s() * livre.length), 1)[0], [x, y] = casa(a, b), t = ['cone', 'caixa', 'cone', 'lata', 'pato'][L.length]; L.push(t === 'caixa' ? { tipo: t, x, y, w: 15, h: 15, a: s() - .5, alt: 12 } : { tipo: t, x, y, r: { cone: 3.4, lata: 3.6, pato: 3 }[t], ...(t === 'cone' && { alt: 10 }), ...(t === 'lata' && { alt: 11, cor: 2 }) }); } return L;
}

// ---------- executar "de cabeça" ----------
class Ensaio extends Mundo {          // o carrinho pula de quadrado em quadrado e anota cada tecla
  constructor(c, q) { super(c); this.q = q; this.passos = []; this.notas = []; }
  poe(tecla, parte = 1, de = 1) {
    if (this.passos.length >= LIMITE) throw new Error('programa longo demais'); const antes = { ...this.r }, d = { frente: 1, tras: -1 }[tecla], g = { esquerda: 1, direita: -1 }[tecla];
    if (d) { this.r.x += CASA * d * COS[this.q]; this.r.y += CASA * d * SEN[this.q]; } if (g) { this.q = quarto(this.q + g); this.r.a += g * Math.PI / 2; }
    this.passos.push({ tecla, bloco: this.bloco.id, tipo: this.bloco.type, parte, de, antes, depois: { ...this.r }, casa: [Math.round((this.r.x + 90) / CASA), Math.round((this.r.y + 60) / CASA)], notas: this.notas }); this.notas = [];
  }
  varios(tecla, n) { if (Math.abs(n - Math.round(n)) > 1e-6) throw new Error('passo quebrado'); n = Math.round(n); for (let k = 1; k <= n; k++) this.poe(tecla, k, n); }
  andar(cm) { this.varios(cm < 0 ? 'tras' : 'frente', Math.abs(cm) / CASA); }
  virar(gr) { this.varios(gr < 0 ? 'direita' : 'esquerda', Math.abs(gr) / 90); }
}
const nomeVar = (ws, b, n) => { const q = b.getInputTargetBlock(n); return q?.type === 'variables_get' ? q.getField('VAR').getText() : null; };
class Leitor extends Programa {       // o mesmo programa do jogo, anotando decisões e voltas pelo caminho
  nota(k, x) { this.m.notas.push({ k, ...x }); }
  *st(b) {
    const m = this.m, dentro = n => this.corpo(b.getInputTargetBlock(n)); m.bloco = b; switch (b.type) {
      case 'b_buzina': m.poe('buzina'); return;
      case 'b_repete': { const n = Math.max(0, Math.round(yield* this.num(b, 'N'))), v = nomeVar(this.ws, b, 'N'); for (let i = 1; i <= n; i++) { this.nota('volta', { i, n, v, bloco: b.id }); yield* dentro('FAZ'); yield 0; } this.nota('fimVolta', { n, v, bloco: b.id }); return; }
      case 'b_ate': for (let i = 1; ; i++) { const sim = yield* this.bool(b, 'SE'); this.nota('ate', { sim, i, bloco: b.id }); if (sim) return; if (i > LIMITE) throw new Error('repetição sem fim'); yield* dentro('FAZ'); yield 0; }
      case 'b_se': case 'b_senao': { const sim = yield* this.bool(b, 'SE'); this.nota('se', { sim, bloco: b.id }); if (sim) yield* dentro('FAZ'); else if (b.type === 'b_senao') yield* dentro('NAO'); return; }
      case 'procedures_callnoreturn': this.nota('entra', { nome: b.getProcedureCall(), bloco: b.id }); yield* this.chama(b); this.nota('sai', { nome: b.getProcedureCall(), bloco: b.id }); return;
    } yield* super.st(b);
  }
}
export function ensaia(ws, f, chao) {        // devolve a lista de passos: { tecla, bloco, antes, depois, notas… }
  const m = new Ensaio({ ...mesa(f), chao }, f.inicio[2] || 0), p = new Leitor(ws, m); for (const v of p.g) { if (v) m.t += 1e-3; } m.passos.sobra = m.notas; return m.passos;
}

// ---------- por que a tecla estava errada ----------
const FALA = { volta: ['O "repetir"', 'O for'], ate: ['O "repetir até"', 'O while'], se: ['"se"', 'if'] };
export function porque(passos, i, tecla, py) {
  const p = passos[i], ant = passos[i - 1], k = py ? 1 : 0, giro = t => t === 'esquerda' || t === 'direita';
  if (p.parte > 1) return p.tipo === 'b_virar' ? `${p.de * 90} graus são ${p.de} giros de 90. Falta girar.` : `${p.de * CASA} cm são ${p.de} quadrados. Você andou ${p.parte - 1}.`;
  if (giro(tecla) && giro(p.tecla)) return 'O lado é outro. Esquerda e direita são as do Blokito, não as suas.';
  if (tecla === 'tras' && p.tecla === 'frente') return 'Aqui ele anda para frente. A frente é o lado dos faróis.'; if (tecla === 'frente' && p.tecla === 'tras') return py ? 'O número negativo faz o Blokito andar de ré.' : 'Aqui ele anda para trás, de ré.';
  const n = p.notas.at(-1); if (n) switch (n.k) {
    case 'se': return `A pergunta do ${FALA.se[k]} deu ${n.sim ? 'sim' : 'não'}. Olhe onde o Blokito está.`;
    case 'ate': return n.sim ? `${FALA.ate[k]} acabou. Agora vem o que está depois dele.` : n.i > 1 ? `${FALA.ate[k]} ainda não acabou. Comece outra volta.` : `Entre na repetição: ${FALA.ate[k].replace('O ', 'o ')} ainda não acabou.`;
    case 'volta': return n.v && n.i === 1 ? `Agora ${n.v} vale ${n.n}: são ${n.n} ${n.n === 1 ? 'volta' : 'voltas'}.` : `${FALA.volta[k]} está na volta ${n.i} de ${n.n}.`;
    case 'fimVolta': return n.n ? `${FALA.volta[k]} já fez ${n.n === 1 ? 'a única volta' : `as ${n.n} voltas`}. Siga em frente no programa.` : `${n.v || 'O número'} vale 0: ${FALA.volta[k].replace('O ', 'o ')} não faz nenhuma volta.`;
    case 'entra': return `Aqui o programa entra na função "${n.nome}". Leia o que está dentro dela.`; case 'sai': return `A função "${n.nome}" acabou. Volte para onde ela foi chamada.`;
  }
  if (ant && ant.tecla === tecla && ant.bloco !== p.bloco) return ant.de > 1 ? `Esse bloco já terminou: ${ant.tipo === 'b_virar' ? ant.de * 90 + ' graus são ' + ant.de + ' giros' : ant.de * CASA + ' cm são ' + ant.de + ' quadrados'}.` : 'Esse bloco já foi. Agora é a vez do próximo.';
  return 'Leia o bloco marcado e tente de novo.'.replace('bloco marcado', py ? 'comando marcado' : 'bloco marcado');
}
