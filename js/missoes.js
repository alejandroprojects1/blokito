// Lista das missões, por categoria, e cenários do modo livre. Cada categoria tem o seu arquivo em js/missoes/.
import { bola, caixa, cone, graus, labirinto, lata, muro, tangente } from './missoes/base.js';
import partida from './missoes/partida.js';
import luz from './missoes/luz.js';
import morcego from './missoes/morcego.js';
import cores from './missoes/cores.js';
import linha, { OITO } from './missoes/linha.js';
import memoria from './missoes/memoria.js';
import engenharia from './missoes/engenharia.js';
import olimpiada from './missoes/olimpiada.js';

export const CAPITULOS = [
  { nome: 'Partida', ideia: 'mover e repetir', cor: '#2f6df6', icone: 'frente', missoes: partida }, { nome: 'Luz e som', ideia: 'mostrar, tocar e esperar', cor: '#d9377f', icone: 'nota', missoes: luz },
  { nome: 'Olhos de morcego', ideia: 'medir distâncias e decidir', cor: '#0b9e8a', icone: 'dist', missoes: morcego }, { nome: 'Caçador de cores', ideia: 'ler o chão e reagir', cor: '#e5322d', icone: 'cor', missoes: cores },
  { nome: 'Seguidor de linha', ideia: 'repetir, sentir e corrigir', cor: '#f0801a', icone: 'linha', missoes: linha }, { nome: 'Memória', ideia: 'guardar números e fazer contas', cor: '#c2512b', icone: 'vari', missoes: memoria },
  { nome: 'Engenharia', ideia: 'criar funções', cor: '#7a4fe0', icone: 'fun', missoes: engenharia }, { nome: 'Olimpíada', ideia: 'juntar tudo', cor: '#e9a100', icone: 'fim', missoes: olimpiada }
];
export const MISSOES = CAPITULOS.flatMap((c, cap) => c.missoes.map(m => ({ ...m, cap })));
MISSOES.forEach((m, i) => { m.n = i + 1; });
// a ordem das 15 primeiras missões, de quando o progresso era guardado pelo número
export const ANTIGAS = ['partida', 'esquina', 'quarteirao', 'escadinha', 'freio', 'corredor', 'labirinto', 'verde', 'cores', 'linha', 'circuito', 'cancela', 'desviar', 'faxina', 'carteiro'];

export const CENARIOS = [
  { id: 'vazio', nome: 'Mesa limpa', cria: () => ({ inicio: { x: 0, y: 0 }, objetos: [], desenho: null }) },
  { id: 'circuito', nome: 'Circuito', cria: () => ({ inicio: { x: OITO[0][0], y: OITO[0][1], a: tangente(OITO) }, objetos: [caixa(52, -18, .4, 18), caixa(-38, 22, -.2, 16)], desenho: p => p.pista(OITO, { fecha: true }) }) },
  { id: 'cores', nome: 'Pista de cores', cria: () => ({ inicio: { x: -95, y: 0 }, objetos: [], desenho: p => { ['vermelho', 'amarelo', 'verde', 'azul', 'preto', 'branco'].forEach((c, i) => { p.faixa(-58 + 31 * i, 40, 20, 34, c); p.faixa(97 - 31 * i, -40, 20, 34, c); }); } }) },
  { id: 'labirinto', nome: 'Labirinto', cria: () => ({ inicio: { x: -100, y: -60 }, objetos: labirinto(false).objetos, desenho: null }) },
  { id: 'arena', nome: 'Arena redonda', cria: () => ({ inicio: { x: 0, y: 0 }, objetos: [[34, 20], [-30, 32], [-38, -20], [10, -44], [44, -16]].map(p => lata(...p)), desenho: p => p.anel(0, 0, 62) }) }
];
export const PECAS = { caixa: (x, y) => caixa(x, y), cone, lata, parede: (x, y) => muro(x, y, 40, 4) };
export { graus };
