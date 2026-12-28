// Executa os blocos dentro do simulador, um instante por vez (funções geradoras: cada yield é um passo do mundo).
import { DT } from './mundo.js';
const OBRIGA = { b_ate: ['SE'], b_se: ['SE'], b_senao: ['SE'], b_espera_ate: ['SE'], b_compara: ['A', 'B'], b_logica: ['A', 'B'], b_nao: ['A'], b_andar: ['CM'], b_virar: ['GR'], b_repete: ['N'], b_espera: ['S'], b_mostra: ['V'], b_velocidade: ['V'], b_rodas: ['E', 'D'], b_conta: ['A', 'B'], b_sorteio: ['A', 'B'], variables_set: ['VALUE'], math_change: ['DELTA'] };
export function verifica(ws) {         // antes de rodar: falta encaixar algo?
  const ini = ws.getTopBlocks(false).find(b => b.type === 'b_inicio'); if (!ini) return { msg: 'Falta o bloco "quando começar".' }; if (!ini.getNextBlock()) return { bloco: ini, msg: 'Encaixe um bloco embaixo de "quando começar".' };
  const vivos = new Set(ini.getDescendants(false)); for (const d of ws.getTopBlocks(false)) if (d.type.startsWith('procedures_def')) d.getDescendants(false).forEach(b => vivos.add(b));
  for (const b of vivos) { if (b.isShadow()) continue; for (const n of OBRIGA[b.type] || []) if (!b.getInputTargetBlock(n)) return { bloco: b, msg: 'Este bloco tem um espaço vazio. Encaixe algo nele.' }; if (/^b_(repete|sempre)$/.test(b.type) && !b.getInputTargetBlock('FAZ')) return { bloco: b, msg: 'Este "repetir" está vazio. Coloque blocos dentro dele.' }; } return null;
}
export class Aviso extends Error {}   // erro que o aluno pode ler
export class Programa {
  constructor(ws, mundo, avisa = () => {}) { this.ws = ws; this.m = mundo; this.avisa = avisa; this.vars = new Map(); this.fim = false; this.prof = 0; this.g = this.principal(); this.passoUnico = false; this.pausado = false; this.pulos = 0; }
  *num(b, n) { const q = b.getInputTargetBlock(n); const v = q ? Number(yield* this.ex(q)) : 0; return Number.isFinite(v) ? v : 0; }
  *bool(b, n) { const q = b.getInputTargetBlock(n); return q ? !!(yield* this.ex(q)) : false; }
  *ex(b) {                              // valores (também andam no tempo: uma função pode mover o carrinho antes de responder)
    const m = this.m, f = n => b.getFieldValue(n); switch (b.type) {
      case 'math_number': return Number(f('NUM')); case 'b_texto': return f('T'); case 'variables_get': return this.vars.get(f('VAR')) ?? 0;
      case 'b_dist': m.usou.dist = m.t; m.usou.lado = f('LADO'); return m.distancia(f('LADO')); case 'b_cor': m.usou.cor = m.t; return m.cor() === f('COR'); case 'b_linha': m.usou.cor = m.t; return m.linha(f('LADO')); case 'b_claridade': m.usou.cor = m.t; return m.claridade(f('LADO')); case 'b_bateu': return m.bateu(); case 'b_crono': return Math.round(m.crono * 10) / 10;
      case 'b_compara': { const a = (yield* this.num(b, 'A')), c = (yield* this.num(b, 'B')), o = f('OP'); return o === '<' ? a < c : o === '>' ? a > c : Math.abs(a - c) < 1e-9; }
      case 'b_logica': return f('OP') === 'e' ? (yield* this.bool(b, 'A')) && (yield* this.bool(b, 'B')) : (yield* this.bool(b, 'A')) || (yield* this.bool(b, 'B')); case 'b_nao': return !(yield* this.bool(b, 'A'));
      case 'b_conta': { const a = (yield* this.num(b, 'A')), c = (yield* this.num(b, 'B')); return { '+': a + c, '-': a - c, '*': a * c, '/': c ? a / c : 0 }[f('OP')]; }
      case 'b_sorteio': { m.usou.sorteio = m.t; let a = Math.round((yield* this.num(b, 'A'))), c = Math.round((yield* this.num(b, 'B'))); if (a > c) [a, c] = [c, a]; return a + Math.floor(m.sorte() * (c - a + 1)); }
      case 'procedures_callreturn': return (yield* this.chama(b)) ?? 0;
    } return 0;
  }
  *corpo(b) { for (; b && !this.fim; b = b.getNextBlock()) { yield b; yield* this.st(b); } }
  *move() { while (this.m.cmd && !this.fim) yield 0; }
  *chama(b) {
    const nome = b.getProcedureCall(), d = this.ws.getTopBlocks(false).find(q => q.type.startsWith('procedures_def') && q.getProcedureDef()[0] === nome); if (!d) return 0; if (++this.prof > 120) throw new Aviso('A função está chamando a si mesma sem parar.');
    const P = d.getVarModels(), ant = P.map(p => this.vars.get(p.getId())), val = []; for (let i = 0; i < P.length; i++) { const q = b.getInputTargetBlock('ARG' + i); val.push(q ? yield* this.ex(q) : 0); } P.forEach((p, i) => this.vars.set(p.getId(), val[i]));
    yield 0; yield* this.corpo(d.getInputTargetBlock('STACK')); let r = 0; if (d.type === 'procedures_defreturn') { const q = d.getInputTargetBlock('RETURN'); r = q ? yield* this.ex(q) : 0; } P.forEach((p, i) => this.vars.set(p.getId(), ant[i])); this.prof--; return r;
  }
  *st(b) {                              // comandos
    const m = this.m, f = n => b.getFieldValue(n), dentro = n => this.corpo(b.getInputTargetBlock(n)); switch (b.type) {
      case 'b_andar': { const c = (yield* this.num(b, 'CM')) * (f('DIR') === 'tras' ? -1 : 1); if (Math.abs(c) > .01) { m.andar(c); yield* this.move(); } return; }
      case 'b_virar': { const g = (yield* this.num(b, 'GR')) * (f('DIR') === 'direita' ? -1 : 1); if (Math.abs(g) > .01) { m.virar(g); yield* this.move(); } return; }
      case 'b_motores': { const v = f('DIR') === 'tras' ? -m.vel : m.vel; m.motores(v, v); return; } case 'b_curvar': { const v = m.vel, l = v * .12; f('DIR') === 'esquerda' ? m.motores(l, v) : m.motores(v, l); return; } case 'b_rodas': m.motores((yield* this.num(b, 'E')), (yield* this.num(b, 'D'))); return;
      case 'b_parar': m.parar(); return; case 'b_velocidade': { const v = Math.max(0, Math.min(100, (yield* this.num(b, 'V')))); if (m.alvoE || m.alvoD) { const k = m.vel ? v / m.vel : 0; m.alvoE *= k; m.alvoD *= k; } m.vel = v; return; }
      case 'b_repete': { const n = Math.max(0, Math.round((yield* this.num(b, 'N')))); for (let i = 0; i < n && !this.fim; i++) { yield* dentro('FAZ'); yield 0; } return; }
      case 'b_sempre': while (!this.fim) { yield* dentro('FAZ'); yield 0; } return; case 'b_ate': while (!this.fim && !(yield* this.bool(b, 'SE'))) { yield* dentro('FAZ'); yield 0; } return;
      case 'b_se': if ((yield* this.bool(b, 'SE'))) yield* dentro('FAZ'); return; case 'b_senao': yield* dentro((yield* this.bool(b, 'SE')) ? 'FAZ' : 'NAO'); return;
      case 'b_espera': { const t = m.t + (yield* this.num(b, 'S')) - 1e-6; while (m.t < t && !this.fim) yield 0; return; } case 'b_espera_ate': while (!this.fim && !(yield* this.bool(b, 'SE'))) yield 0; return; case 'b_zera': m.crono = 0; return;
      case 'b_farol': m.farol = f('LIGA') === 'sim'; return; case 'b_led': m.led = f('COR'); return; case 'b_buzina': m.eventos.push({ t: 'buzina' }); m.dados.buzina = m.t; m.dados.buzinas = (m.dados.buzinas || 0) + 1; { const t = m.t + .35; while (m.t < t && !this.fim) yield 0; } return;
      case 'b_nota': m.eventos.push({ t: 'nota', f: Number(f('NOTA')) }); (m.dados.notas ||= []).push(Number(f('NOTA'))); { const t = m.t + .32; while (m.t < t && !this.fim) yield 0; } return; case 'b_mostra': { const q = b.getInputTargetBlock('V'), v = q ? yield* this.ex(q) : ''; m.tela = v === true ? 'sim' : v === false ? 'não' : typeof v === 'number' ? String(Math.round(v * 10) / 10).replace('.', ',') : String(v); (m.dados.telas ||= []).push({ v: m.tela, t: m.t }); m.eventos.push({ t: 'tela' }); return; }
      case 'variables_set': { const q = b.getInputTargetBlock('VALUE'); this.vars.set(f('VAR'), q ? yield* this.ex(q) : 0); return; } case 'math_change': this.vars.set(f('VAR'), Number(this.vars.get(f('VAR')) ?? 0) + (yield* this.num(b, 'DELTA'))); return; case 'procedures_callnoreturn': yield* this.chama(b); return;
    }
  }
  *principal() { const i = this.ws.getTopBlocks(false).find(b => b.type === 'b_inicio'); yield* this.corpo(i?.getNextBlock()); }
  tique() {                             // avança o programa até o próximo instante e o mundo em DT
    if (this.pausado) return false;
    if (!this.fim) for (let n = 0; n < 5000; n++) {
      if (this.guardado) { this.guardado = null; } else { const r = this.g.next(); if (r.done) { this.fim = this.m.acabou = true; this.avisa('fim'); break; } if (r.value === 0) break; this.atual = r.value; this.avisa('bloco', r.value); if (this.passoUnico) { this.pausado = true; this.guardado = r.value; this.passoUnico = false; return false; } }
    }
    this.m.passo(DT); return true;
  }
  proximo() { this.pausado = false; this.passoUnico = true; }   // executa o bloco atual e para no seguinte
}
