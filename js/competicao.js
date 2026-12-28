// Competição do Piloto: programas inventados na hora, cada vez mais difíceis. Aqui fica a parte sem tela:
// sortear um programa do nível, conferir se ele cabe no tabuleiro e calcular tempo e pontos.
import { TINTA } from './tapete.js';
import { C, D, V, andar, ate, buzinar, chama, conta as calcula, funcao, guarda, igual, menor, nao, programa, repete, se, senao, soma, virar } from './missoes/base.js';
import { conta } from './blocos.js';
import { CASA, COLUNAS, LINHAS, ensaia } from './piloto.js';

// ---------- para ajustar a dificuldade, mude estes números ----------
export const VIDAS = 3, POR_NIVEL = 3;                                                      // programas certos para subir de nível
export const PONTOS = { tecla: 10, programa: 50, segundo: 5, erro: 30 };                    // erro ou tempo esgotado tira 30 pontos e uma vida
export const TEMPO = { base: 7, tecla: 1.1, bloco: 1.6, aperto: .0125, menor: .55 };        // segundos: base + por tecla + por bloco. A cada programa certo o tempo encolhe um pouco
const TECLAS = [[3, 7], [4, 10], [6, 14], [5, 12], [4, 13], [4, 14], [5, 15], [8, 20]];     // quantas teclas um programa pede em cada nível: mínimo e máximo

export const nivelDe = feitos => Math.min(TECLAS.length - 1, Math.floor(feitos / POR_NIVEL));
export const tempoDe = (teclas, blocos, feitos) => Math.round((TEMPO.base + TEMPO.tecla * teclas + TEMPO.bloco * blocos) * Math.max(TEMPO.menor, 1 - TEMPO.aperto * feitos));
export const premio = resta => PONTOS.programa + PONTOS.segundo * Math.max(0, Math.floor(resta));

// ---------- moldes de programa, um grupo por nível ----------
const F = (n = 1) => andar(30 * n), T = (n = 1) => andar(30 * n, 'tras'), BI = buzinar, perto = () => menor(D('frente'), 20), CORES = ['verde', 'vermelho', 'azul', 'amarelo'], NOMES = ['passo', 'curva', 'salto', 'canto', 'festa', 'giro', 'pulo'];
function moldes(s) {          // s: sorteio entre 0 e 1. Cada molde devolve { L: programa, e se precisar: G: funções, vars, cores: o que o chão pode ter, caixas: quantas }
  const n = (a, b) => a + Math.floor(s() * (b - a + 1)), um = L => L[Math.floor(s() * L.length)], sim = p => s() < p, dois = L => { const a = um(L); return [a, um(L.filter(x => x !== a))]; };
  const giro = () => virar(um(['esquerda', 'direita'])), ES = () => virar('esquerda'), DI = () => virar('direita'), par = (name, id) => [{ name, id }];
  const fim = () => um([[], [BI()], [giro(), F()], [F()], [giro(), F(), BI()]]), corpo = () => um([() => [F()], () => [F(), BI()], () => [BI(), F()], () => [F(), giro()], () => [F(2), giro()], () => [F(), ES(), F(), DI()], () => [F(), DI(), F(), ES()], () => [giro(), F()], () => [F(2), T()]])();
  const passo = [() => { const L = [], q = n(3, 5); let u = ''; while (L.length < q) { const t = um(['f', 'f', 'g', 'g', 'b', 't'].filter(k => k !== u && !(u === 'f' && k === 't') && !(u === 't' && k === 'f'))); L.push({ f: () => F(n(1, 3)), g: () => sim(.12) ? virar('direita', 180) : giro(), b: BI, t: () => T(n(1, 2)) }[t]()); u = t; } return { L }; }];
  const novo = [() => ({ L: [...(sim(.35) ? um([[F()], [giro()], [BI()]]) : []), repete(n(2, 4), ...corpo()), ...fim()] }), () => ({ L: [repete(n(2, 3), F()), giro(), repete(n(2, 3), um([F, BI])()), ...um([[], [BI()]])] })];
  const voltas = [() => ({ L: [repete(n(2, 3), repete(n(2, 3), F()), ...um([[giro()], [BI()], [giro(), F()], [giro(), BI()]])), ...fim()] }), () => ({ L: [repete(2, repete(n(2, 3), F(), BI()), giro()), ...fim()] }), () => ({ L: [repete(2, repete(n(2, 3), F()), giro(), repete(2, um([F, BI])()), giro())] }), () => ({ L: [repete(2, repete(4, F(), giro()), F(2)), BI()] }), () => ({ L: [repete(n(2, 3), BI(), repete(2, F()), giro())] })];
  const cores = [
    () => { const a = um(CORES); return { L: [repete(n(4, 6), F(), se(C(a), um([giro, giro, BI])())), ...um([[], [BI()]])], cores: [a] }; }, () => { const [a, b] = dois(CORES); return { L: [repete(n(4, 6), F(), se(C(a), ES()), se(C(b), DI()))], cores: [a, b] }; },
    () => { const a = um(CORES), [x, y] = um([[BI, DI], [BI, ES], [ES, BI], [DI, BI]]); return { L: [repete(n(3, 5), F(), senao(C(a), [x()], [y()]))], cores: [a] }; }, () => { const a = um(CORES); return { L: [repete(n(4, 5), F(), se(nao(C(a)), BI())), ...um([[], [giro(), F()]])], cores: [a] }; }, () => { const a = um(CORES); return { L: [repete(n(4, 6), se(C(a), giro()), F())], cores: [a] }; } ];
  const quando = [
    () => { const a = um(CORES); return { L: [ate(C(a), F()), ...um([[BI()], [giro(), F()], [giro(), F(), BI()]])], cores: [a], raro: true }; }, () => { const a = um(CORES), [x, y] = um([[ES, DI], [DI, ES]]); return { L: [ate(C(a), F(), x(), F(), y()), ...um([[], [BI()]])], cores: [a], raro: true }; },
    () => ({ L: [ate(perto(), F()), giro(), ate(perto(), F()), BI()], caixas: n(2, 4) }), () => ({ L: [repete(n(2, 4), ate(perto(), F()), giro())], caixas: n(3, 5) }), () => { const a = um(CORES); return { L: [ate(C(a), senao(perto(), [giro()], [F()])), BI()], cores: [a], caixas: n(4, 7), raro: true }; } ];
  const memoria = [
    () => { const v = um(['passos', 'n', 'casas']); return { L: [guarda('p', n(2, 4)), repete(V('p'), F()), giro(), guarda('p', n(1, 3)), repete(V('p'), um([F, F, BI])())], vars: { p: v } }; }, () => ({ L: [guarda('l', 1), repete(3, repete(V('l'), F()), giro(), soma('l', 1))], vars: { l: 'lado' } }), () => ({ L: [guarda('n', n(2, 3)), ate(igual(V('n'), 0), repete(V('n'), F()), giro(), soma('n', -1)), ...um([[], [BI()]])], vars: { n: 'n' } }),
    () => { const a = um(CORES); return { L: [guarda('p', 0), repete(n(4, 5), F(), se(C(a), soma('p', 1))), repete(V('p'), BI())], cores: [a, um(CORES)], vars: { p: 'pontos' } }; }, () => { const a = n(1, 2), b = n(1, 2); return { L: [guarda('a', a), soma('a', b), repete(V('a'), F()), giro(), repete(calcula(V('a'), '-', 1), F())], vars: { a: 'a' } }; }, () => { const a = n(1, 2); return { L: [guarda('a', a), guarda('b', calcula(V('a'), '+', n(1, 2))), repete(V('b'), F()), giro(), repete(V('a'), um([F, BI])()), ...um([[], [giro(), F()]])], vars: { a: 'a', b: 'b' } }; } ];
  const dentro = () => um([() => [F(), giro()], () => [F(2), giro()], () => [F(), BI()], () => [F(), ES(), F(), DI()], () => [giro(), F()], () => [BI(), F()]])();
  const funcoes = [
    () => { const a = um(NOMES); return { L: [chama(a), ...um([[], [giro()], [BI()], [F()]]), chama(a), ...um([[], [BI()], [chama(a)]])], G: [funcao(a, dentro())] }; }, () => { const [a, b] = dois(NOMES); return { L: um([[a, b, a], [a, b, b, a], [a, a, b], [b, a, a, b]]).map(q => chama(q)), G: [funcao(a, dentro()), funcao(b, um([[BI(), BI()], [giro()], [giro(), F()], [BI(), giro()]]))] }; },
    () => { const x = dentro(), a = um(NOMES); return { L: [repete(n(2, 3), chama(a)), ...fim()], G: [funcao(a, x)] }; }, () => { const g = um([ES, DI]), q = n(2, 3); return { L: Array.from({ length: q }, () => chama('lado', ['tamanho'], n(1, 4))), G: [funcao('lado', [repete(V('t'), F()), g()], par('tamanho', 't'))], vars: { t: 'tamanho' } }; } ];
  const cabeca = [
    () => { const a = um(CORES), [x, y] = um([[[ES()], [DI()]], [[BI(), BI()], [BI()]], [[BI(), ES()], [DI()]]]); return { L: [...Array.from({ length: n(2, 3) }, () => chama('trecho', ['casas'], n(1, 3))), ...um([[], [BI()]])], G: [funcao('trecho', [repete(V('k'), F()), senao(C(a), x, y), ...(x.length + y.length === 3 && x[0].type === y[0].type ? [giro()] : [])], par('casas', 'k'))], vars: { k: 'casas' }, cores: [a] }; },
    () => { const a = um(CORES); return { L: [guarda('n', n(3, 4)), ate(igual(V('n'), 0), repete(V('n'), F()), se(C(a), BI()), giro(), soma('n', -1))], vars: { n: 'n' }, cores: [a] }; }, () => { const [a, b] = dois(CORES); return { L: [repete(n(5, 6), F(), senao(C(a), [ES()], [senao(C(b), [DI()], [BI()])]))], cores: [a, b] }; }, () => { const a = um(CORES); return { L: [ate(C(a), senao(perto(), [giro()], [F()])), BI(), giro(), ate(perto(), F())], cores: [a], caixas: n(4, 7), raro: true }; },
    () => { const [a, b] = dois(NOMES); return { L: [repete(n(2, 3), chama(a))], G: [funcao(a, [repete(2, chama(b)), giro()]), funcao(b, um([[F(), BI()], [F()], [F(), BI(), F()]]))] }; }, ...voltas.slice(0, 3), cores[1], quando[4], memoria[1], funcoes[1], funcoes[3] ];
  return { um, n, grupos: [passo, novo, voltas, cores, quando, memoria, funcoes, cabeca] };
}

// ---------- inventar e conferir ----------
const RGB = Object.fromEntries(Object.entries(TINTA).map(([k, h]) => [k, [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))])), MESA_VAZIA = [90, 102, 112], celula = (x, y) => [Math.round((x + 90) / CASA), Math.round((y + 60) / CASA)].join();
function chato(P) {           // desfaz o que acabou de fazer, gira sem parar ou só buzina
  const t = P.map(p => ({ frente: 'F', tras: 'T', esquerda: 'E', direita: 'D', buzina: 'B' })[p.tecla]).join(''); return /ED|DE|FT|TF|EEE|DDD|BBBB|FFFFFF/.test(t) || !/[ED]/.test(t) && !/B/.test(t) || !/[FT]/.test(t);
}
// tamanho que os blocos vão ter na tela, sem precisar desenhar: altura e largura de cada tipo, medidas no editor
const ALTO = { b_inicio: 65, b_buzina: 48, b_repete: 72, b_se: 74, b_ate: 74, b_senao: 117, procedures_defnoreturn: 74, procedures_callnoreturn: 48 }, LARGO = { b_inicio: 167, b_buzina: 100, b_andar: 300, b_virar: 311, b_repete: 264, b_se: 342, b_senao: 342, b_ate: 384, variables_set: 340, math_change: 292, procedures_defnoreturn: 280, procedures_callnoreturn: 130 };
const filho = (b, n) => b.inputs?.[n]?.block;
function mede(b) { let w = 0, h = 8; for (; b; b = b.next?.block) { const c = filho(b, 'SE')?.type; w = Math.max(w, (LARGO[b.type] || 300) + (c === 'b_compara' ? 160 : c === 'b_nao' ? 64 : 0)); h += (ALTO[b.type] || 50) + (c === 'b_compara' || c === 'b_nao' ? 8 : 0) + (b.type === 'procedures_callnoreturn' ? 40 * (b.extraState?.params?.length || 0) : 0); for (const n of ['FAZ', 'NAO', 'STACK']) { const d = filho(b, n); if (d) { const m = mede(d); w = Math.max(w, m[0] + 16); h += m[1] - 8; } } } return [w, h]; }
export function aperto(prog, tela) {      // 1 = ocupa a tela toda. Maior que 1 = precisaria rolar para ler
  const T = prog.blocks.blocks, p = mede(T.find(b => b.type === 'b_inicio')), fs = T.filter(b => b.type !== 'b_inicio').map(mede), fw = Math.max(0, ...fs.map(m => m[0])), fh = fs.reduce((a, m) => a + m[1] + 26, -26), usa = (w, h) => Math.max(w / tela.w, h / tela.h);
  return fs.length ? Math.min(usa(p[0] + 44 + fw, Math.max(p[1], fh)), usa(Math.max(p[0], fw), p[1] + 34 + fh)) : usa(...p);
}
let mesaDeTeste, ultimos = [], ultimoMolde = null;
export function inventa(nivel, inicio, s, tela) {      // uma fase nova: mesmo formato das fases do Piloto, com os passos já calculados. tela: o espaço para os blocos, para sortear programas que apareçam inteiros
  const { um, n, grupos } = moldes(s), ws = mesaDeTeste ||= new window.Blockly.Workspace(), [min, max] = TECLAS[nivel], livreDe = (...L) => { let c; do c = [n(0, COLUNAS - 1), n(0, LINHAS - 1)]; while (L.some(q => String(q.slice(0, 2)) === String(c))); return c; };
  let molde; for (let vez = 0; vez < 900; vez++) {
    // 30 tentativas com cada molde, para todos aparecerem por igual. Nas últimas, o programa começa com um giro: ajuda quando o carrinho parou num canto
    const L = grupos[nivel], volta = vez % 30; if (!volta) do molde = n(0, L.length - 1); while (L.length > 1 && (nivel + '.' + molde) === ultimoMolde); const q = L[molde](); if (volta > 14 && q.L[0].type !== 'b_virar') q.L.unshift(virar(um(['esquerda', 'direita']), um([90, 180])));
    const prog = programa(q.L, q.G, q.vars); if (tela && aperto(prog, tela) > 1 + .1 * Math.floor(vez / 60)) continue; const txt = JSON.stringify(prog); if (ultimos.includes(txt)) continue; ws.clear(); window.Blockly.serialization.workspaces.load(prog, ws);
    for (let mesa = 0; mesa < (q.caixas ? 8 : q.cores ? 5 : 1); mesa++) {
      const caixas = []; while (caixas.length < (q.caixas || 0)) caixas.push(livreDe(inicio, ...caixas)); const visto = new Map(); let perguntas = 0;
      const chao = (x, y) => { const c = celula(x, y); if (!q.cores) return MESA_VAZIA; if (!visto.has(c)) { perguntas++; visto.set(c, s() < (q.raro ? perguntas < 3 ? .04 : .3 : .48) ? um(q.cores) : ''); } return RGB[visto.get(c)] || MESA_VAZIA; };      // o chão ganha cor quando o sensor pergunta
      const f = { inicio, caixas, programa: prog }; let P; try { P = ensaia(ws, f, chao); } catch { continue; } if (P.length < min || P.length > max || chato(P)) continue;
      const tem = new Set(caixas.map(String)); if (P.some(({ casa: [a, b] }) => a < 0 || b < 0 || a >= COLUNAS || b >= LINHAS || tem.has(a + ',' + b))) continue;
      const N = [...P.flatMap(p => p.notas), ...P.sobra], S = N.filter(x => x.k === 'se'), A = N.filter(x => x.k === 'ate'); if (S.length && !(S.some(x => x.sim) && S.some(x => !x.sim)) || A.length && !A.some(x => x.i > 2) || q.caixas && ![...caixas].some(([a, b]) => P.some(({ casa: [c, d] }) => Math.abs(a - c) + Math.abs(b - d) === 1))) continue;
      const cores = {}; for (const [c, cor] of visto) if (cor) (cores[cor] ||= []).push(c.split(',').map(Number)); if (q.cores) for (let i = n(1, 3), t = 0; i && t < 30; t++) { const c = livreDe(inicio, ...caixas), v = String(c); if (visto.has(v)) continue; visto.set(v, 'extra'); (cores[um(q.cores)] ||= []).push(c); i--; }      // e umas cores a mais, onde o programa não pergunta
      ultimos = [txt, ...ultimos].slice(0, 8); ultimoMolde = nivel + '.' + molde; return { ...f, cores, cap: nivel, sem: nivel === TECLAS.length - 1, id: String.fromCharCode(97 + n(0, 25), 97 + n(0, 25)) + n(0, 99), passos: P, blocos: conta(ws) };
    }
  }
  return inventa(Math.max(0, nivel - 1), inicio, s, tela);
}
export const onde = p => [...p.casa, ((Math.round(p.depois.a / (Math.PI / 2)) % 4) + 4) % 4];      // lugar e lado em que o carrinho ficou
