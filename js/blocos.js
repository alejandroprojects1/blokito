// Blocos do Blokito sobre o Blockly: definição, tema, caixa de ferramentas e tradução para Python.
const B = window.Blockly;
export const CORES = { inicio: '#e9a100', mov: '#2f6df6', sens: '#0b9e8a', rep: '#f0801a', dec: '#7a4fe0', tempo: '#c98a00', luz: '#d9377f', contas: '#3f9b3a', vari: '#c2512b', fun: '#5b6b86' };
export const svg = (d, cor = '#fff', w = 2.2) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${cor}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const ICONE = {
  play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none"/>', frente: '<path d="M12 20V5M5.5 11.5 12 5l6.5 6.5"/>', giro: '<path d="M19 8.5A8 8 0 1 0 20 13M19.5 3.5v5h-5"/>', motor: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.2"/><path d="M12 4.5v5M12 14.5v5M4.5 12h5M14.5 12h5"/>', curva: '<path d="M6 20c0-8 3-11 11-11M12.5 4.5 17 9l-4.5 4.5"/>', parar: '<path d="M8.3 3h7.400L21 8.300v7.400L15.7 21H8.300L3 15.700V8.300z"/><path d="M9 12h6"/>', vel: '<path d="M4 17a8.5 8.5 0 1 1 16 0M12 15l4-5.5"/>',
  dist: '<path d="M4 9v6M8 7c2.5 3 2.5 7 0 10M12 5c4 4 4 10 0 14M16 3c5.5 5 5.5 13 0 18"/>', cor: '<path d="M12 3.500s6.5 6.8 6.5 11a6.5 6.5 0 0 1-13 0c0-4.2 6.5-11 6.5-11z"/>', linha: '<path d="M4 18c5 0 4-12 9-12 4 0 3 6 7 6"/>', luzn: '<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2.500M12 19v2.500M2.5 12H5M19 12h2.500M5.3 5.300l1.8 1.800M16.9 16.900l1.8 1.800M5.3 18.700l1.8-1.800M16.9 7.100l1.8-1.8"/>', bateu: '<path d="m12 3 2 5.500L19.5 6l-2 5.500L22 14l-5.5 1.500L18 21l-6-3.500L6 21l1.5-5.500L2 14l4.5-2.5-2-5.500L10 8.500z"/>',
  repete: '<path d="M17 3.5 20.5 7 17 10.500M20 7H8.500A5 5 0 0 0 3.5 12M7 20.5 3.5 17 7 13.500M4 17h11.500a5 5 0 0 0 5-5"/>', se: '<path d="M12 21v-7M12 14 5 6M12 14l7-8M5 11V6h5M19 11V6h-5"/>', tempo: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M9.5 2.500h5"/>', som: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.5 9.500zM15.5 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', farol: '<path d="M10 5c-4 0-6 3-6 7s2 7 6 7c2 0 3-3 3-7s-1-7-3-7zM16.5 8l4-1M17 12h4.500M16.5 16l4 1"/>', led: '<path d="M9 18h6M10 21h4M8.5 15A6.5 6.5 0 1 1 15.5 15c-.6.6-.8 1.3-.8 2h-5.400c0-.7-.2-1.4-.8-2z"/>', nota: '<path d="M9 18V5.500l11-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>', tela: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M9 21h6M7 9h6M7 12.500h9"/>',
  contas: '<path d="M4 7.500h6M7 4.500v6M14 7.500h6M4.5 14.500l5 5M9.5 14.500l-5 5M14 15.500h6M14 18.800h6"/>', vari: '<path d="M4 8.5 12 4l8 4.500v7L12 20l-8-4.500zM4 8.500l8 4.5 8-4.500M12 13v7"/>', fun: '<path d="M9 4C6 4 7.5 11 4.5 12 7.5 13 6 20 9 20M15 4c3 0 1.5 7 4.5 8-3 1-1.5 8-4.5 8"/>', fim: '<path d="M5 21V4M5 5c5-3 8 3 14 0v9c-6 3-9-3-14 0"/>'
};
const uri = (n, cor = '#fff') => 'data:image/svg+xml,' + encodeURIComponent(svg(ICONE[n].replaceAll('currentColor', cor), cor));
const img = (n, t = 20) => ({ type: 'field_image', src: uri(n), width: t, height: t, alt: '' });
const bola = c => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5" fill="${c}" stroke="#fff" stroke-width="2.5"/></svg>`);
const HEX = { vermelho: '#e5322d', amarelo: '#ffc400', verde: '#17a34a', azul: '#1769e8', preto: '#0d0f12', branco: '#f4f4f0', roxo: '#8b3ff0', ciano: '#19d3f5', rosa: '#ff4fa3' };
const opCor = L => L.map(c => [{ src: bola(HEX[c]), width: 22, height: 22, alt: c }, c]);
const num = (nome, v) => ({ [nome]: { shadow: { type: 'math_number', fields: { NUM: v } } } });
const stm = (type, estilo, message0, args0, extra = {}) => ({ type, message0, args0, previousStatement: null, nextStatement: null, style: estilo, inputsInline: true, ...extra });
const val = (type, estilo, saida, message0, args0) => ({ type, message0, args0, output: saida, style: estilo, inputsInline: true });
const dd = (name, options) => ({ type: 'field_dropdown', name, options }), iv = (name, check) => ({ type: 'input_value', name, check });
const LADOS = [['esquerda', 'esquerda'], ['direita', 'direita']], TRES = [['à frente', 'frente'], ['à esquerda', 'esquerda'], ['à direita', 'direita']], SOB = [['no meio', 'meio'], ['à esquerda', 'esquerda'], ['à direita', 'direita']];

B.defineBlocksWithJsonArray([
  { type: 'b_inicio', message0: '%1 quando começar', args0: [img('play')], nextStatement: null, style: 'inicio' },
  stm('b_andar', 'mov', '%1 andar %2 %3 cm', [img('frente'), dd('DIR', [['para frente', 'frente'], ['para trás', 'tras']]), iv('CM', 'Number')]),
  stm('b_virar', 'mov', '%1 virar à %2 %3 graus', [img('giro'), dd('DIR', LADOS), iv('GR', 'Number')]),
  stm('b_motores', 'mov', '%1 ligar motores %2', [img('motor'), dd('DIR', [['para frente', 'frente'], ['para trás', 'tras']])]),
  stm('b_curvar', 'mov', '%1 ir curvando à %2', [img('curva'), dd('DIR', LADOS)]),
  stm('b_rodas', 'mov', '%1 força das rodas: esquerda %2 %% direita %3 %%', [img('motor'), iv('E', 'Number'), iv('D', 'Number')]),
  stm('b_parar', 'mov', '%1 parar', [img('parar')]),
  stm('b_velocidade', 'mov', '%1 mudar velocidade para %2 %%', [img('vel'), iv('V', 'Number')]),
  val('b_dist', 'sens', 'Number', '%1 distância %2', [img('dist'), dd('LADO', TRES)]),
  val('b_cor', 'sens', 'Boolean', '%1 vejo a cor %2 ?', [img('cor'), dd('COR', opCor(['vermelho', 'amarelo', 'verde', 'azul', 'preto', 'branco']))]),
  val('b_linha', 'sens', 'Boolean', '%1 linha preta %2 ?', [img('linha'), dd('LADO', SOB)]),
  val('b_claridade', 'sens', 'Number', '%1 claridade do chão %2', [img('luzn'), dd('LADO', SOB)]),
  val('b_bateu', 'sens', 'Boolean', '%1 bati em algo?', [img('bateu')]),
  stm('b_repete', 'rep', '%1 repetir %2 vezes', [img('repete'), iv('N', 'Number')], { message1: '%1', args1: [{ type: 'input_statement', name: 'FAZ' }] }),
  { ...stm('b_sempre', 'rep', '%1 repetir para sempre', [img('repete')], { message1: '%1', args1: [{ type: 'input_statement', name: 'FAZ' }] }), nextStatement: undefined },
  stm('b_ate', 'rep', '%1 repetir até que %2', [img('repete'), iv('SE', 'Boolean')], { message1: '%1', args1: [{ type: 'input_statement', name: 'FAZ' }] }),
  stm('b_se', 'dec', '%1 se %2 então', [img('se'), iv('SE', 'Boolean')], { message1: '%1', args1: [{ type: 'input_statement', name: 'FAZ' }] }),
  stm('b_senao', 'dec', '%1 se %2 então', [img('se'), iv('SE', 'Boolean')], { message1: '%1', args1: [{ type: 'input_statement', name: 'FAZ' }], message2: '%1 senão', args2: [{ type: 'field_image', src: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==', width: 1, height: 34, alt: '' }], message3: '%1', args3: [{ type: 'input_statement', name: 'NAO' }] }),
  val('b_compara', 'dec', 'Boolean', '%1 %2 %3', [iv('A', 'Number'), dd('OP', [['<', '<'], ['>', '>'], ['=', '=']]), iv('B', 'Number')]),
  val('b_logica', 'dec', 'Boolean', '%1 %2 %3', [iv('A', 'Boolean'), dd('OP', [['e', 'e'], ['ou', 'ou']]), iv('B', 'Boolean')]),
  val('b_nao', 'dec', 'Boolean', 'não %1', [iv('A', 'Boolean')]),
  stm('b_espera', 'tempo', '%1 esperar %2 segundos', [img('tempo'), iv('S', 'Number')]),
  stm('b_espera_ate', 'tempo', '%1 esperar até que %2', [img('tempo'), iv('SE', 'Boolean')]),
  val('b_crono', 'tempo', 'Number', '%1 cronômetro', [img('tempo')]),
  stm('b_zera', 'tempo', '%1 zerar cronômetro', [img('tempo')]),
  stm('b_farol', 'luz', '%1 %2 faróis', [img('farol'), dd('LIGA', [['acender', 'sim'], ['apagar', 'nao']])]),
  stm('b_led', 'luz', '%1 luzes do teto na cor %2', [img('led'), dd('COR', opCor(['vermelho', 'amarelo', 'verde', 'ciano', 'azul', 'roxo', 'rosa', 'branco']))]),
  stm('b_buzina', 'luz', '%1 buzinar', [img('som')]),
  stm('b_nota', 'luz', '%1 tocar nota %2', [img('nota'), dd('NOTA', [['dó', '261.6'], ['ré', '293.7'], ['mi', '329.6'], ['fá', '349.2'], ['sol', '392'], ['lá', '440'], ['si', '493.9'], ['dó agudo', '523.3']])]),
  stm('b_mostra', 'luz', '%1 mostrar na tela %2', [img('tela'), iv('V')]),
  val('b_texto', 'luz', 'String', '%1', [{ type: 'field_input', name: 'T', text: 'Oi!' }]),
  val('b_conta', 'contas', 'Number', '%1 %2 %3', [iv('A', 'Number'), dd('OP', [['+', '+'], ['−', '-'], ['×', '*'], ['÷', '/']]), iv('B', 'Number')]),
  val('b_sorteio', 'contas', 'Number', 'sortear de %1 a %2', [iv('A', 'Number'), iv('B', 'Number')])
]);
Object.assign(B.Msg, {
  PROCEDURES_DEFNORETURN_TITLE: 'função', PROCEDURES_DEFRETURN_TITLE: 'função', PROCEDURES_DEFNORETURN_PROCEDURE: 'minha função', PROCEDURES_DEFRETURN_PROCEDURE: 'meu cálculo', PROCEDURES_DEFNORETURN_COMMENT: '', PROCEDURES_DEFRETURN_COMMENT: '', PROCEDURES_BEFORE_PARAMS: 'recebe:', PROCEDURES_CALL_BEFORE_PARAMS: 'com:',
  VARIABLES_SET: 'guardar em %1 o valor %2', MATH_CHANGE_TITLE: 'somar em %1 o valor %2', VARIABLES_DEFAULT_NAME: 'pontos', NEW_VARIABLE: 'Criar variável'
});
// números com vírgula, como se escreve em português
const FN = B.FieldNumber.prototype, confere = FN.doClassValidation_, lido = FN.getText_, comVirgula = v => String(v).replace('.', ',');
FN.doClassValidation_ = function (v) { return confere.call(this, typeof v === 'string' ? v.trim().replace(',', '.') : v); }; FN.getText_ = function () { return lido.call(this) ?? comVirgula(this.getValue()); }; FN.getEditorText_ = comVirgula;
for (const n of ['blockComment', 'blockDisable', 'blockHelp', 'blockInline', 'blockCollapseExpand', 'collapseWorkspace', 'expandWorkspace']) if (B.ContextMenuRegistry.registry.getItem(n)) B.ContextMenuRegistry.registry.unregister(n);
const escuro = (h, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const estilos = Object.fromEntries(Object.entries(CORES).map(([k, c]) => [k, { colourPrimary: c, colourSecondary: escuro(c, .86), colourTertiary: escuro(c, .78) }]));
Object.assign(estilos, { inicio: { ...estilos.inicio, hat: 'cap' }, math_blocks: estilos.contas, variable_blocks: estilos.vari, variable_dynamic_blocks: estilos.vari, procedure_blocks: estilos.fun });
export const TEMA = B.Theme.defineTheme('blokito', { name: 'blokito', base: B.Themes.Zelos, startHats: false, blockStyles: estilos, fontStyle: { family: "'Red Hat Text', sans-serif", weight: '650', size: 11.5 },
  componentStyles: { workspaceBackgroundColour: '#f6f7fa', toolboxBackgroundColour: '#ffffff', flyoutBackgroundColour: '#ffffff', flyoutOpacity: .97, scrollbarColour: '#c5ccd8', scrollbarOpacity: .6, insertionMarkerColour: '#1b2433', insertionMarkerOpacity: .25, cursorColour: '#1b2433' } });

const CAIXA = [
  ['mov', 'Movimento', 'frente', [{ type: 'b_andar', inputs: num('CM', 40) }, { type: 'b_virar', inputs: num('GR', 90) }, { type: 'b_motores' }, { type: 'b_curvar' }, { type: 'b_rodas', inputs: { ...num('E', 50), ...num('D', 20) } }, { type: 'b_parar' }, { type: 'b_velocidade', inputs: num('V', 80) }]],
  ['sens', 'Sensores', 'dist', [{ type: 'b_dist' }, { type: 'b_cor' }, { type: 'b_linha' }, { type: 'b_claridade' }, { type: 'b_bateu' }]],
  ['rep', 'Repetição', 'repete', [{ type: 'b_repete', inputs: num('N', 4) }, { type: 'b_sempre' }, { type: 'b_ate' }]],
  ['dec', 'Decisão', 'se', [{ type: 'b_se' }, { type: 'b_senao' }, { type: 'b_compara', inputs: num('B', 20) }, { type: 'b_logica' }, { type: 'b_nao' }]],
  ['tempo', 'Tempo', 'tempo', [{ type: 'b_espera', inputs: num('S', 1) }, { type: 'b_espera_ate' }, { type: 'b_crono' }, { type: 'b_zera' }]],
  ['luz', 'Luz e som', 'led', [{ type: 'b_buzina' }, { type: 'b_farol' }, { type: 'b_led' }, { type: 'b_nota' }, { type: 'b_mostra', inputs: { V: { shadow: { type: 'b_texto', fields: { T: 'Oi!' } } } } }]],
  ['contas', 'Contas', 'contas', [{ type: 'math_number', fields: { NUM: 10 } }, { type: 'b_conta', inputs: { ...num('A', 1), ...num('B', 1) } }, { type: 'b_sorteio', inputs: { ...num('A', 1), ...num('B', 10) } }]],
  ['vari', 'Variáveis', 'vari', 'VARIABLE'], ['fun', 'Funções', 'fun', 'FUNCOES']
];
export function caixa(so) {        // so: lista de blocos liberados (vazio = todos)
  const contents = []; for (const [id, name, ic, c] of CAIXA) {
    const base = { kind: 'category', name, categorystyle: id + '_cat', toolboxitemid: id, cssConfig: { container: 'cat cat-' + id } };
    if (typeof c === 'string') { if (!so || so.includes(id)) contents.push({ ...base, custom: c }); }
    else { const L = c.filter(b => !so || so.includes(b.type)); if (L.length) contents.push({ ...base, contents: L.map(b => ({ kind: 'block', ...b })) }); }
  } return { kind: 'categoryToolbox', contents };
}
for (const [id] of CAIXA) TEMA.setCategoryStyle(id + '_cat', { colour: CORES[id] });
class Categoria extends B.ToolboxCategory {          // ícone redondo colorido + nome
  createIconDom_() { const i = document.createElement('span'), id = this.toolboxItemDef_.toolboxitemid; i.className = 'cat-icone'; i.style.background = CORES[id]; i.innerHTML = svg(ICONE[CAIXA.find(c => c[0] === id)[2]]); return i; }
  addColourBorder_() {}
  setSelected(s) { super.setSelected(s); this.rowDiv_.style.backgroundColor = ''; this.rowDiv_.classList.toggle('aberta', !!s); }
}
B.registry.register(B.registry.Type.TOOLBOX_ITEM, B.ToolboxCategory.registrationName, Categoria, true);
export function funcoesDoMenu(ws) {
  const L = [{ kind: 'block', type: 'procedures_defnoreturn', fields: { NAME: 'minha função' } }, { kind: 'block', type: 'procedures_defreturn', fields: { NAME: 'meu cálculo' } }], [sem, com] = B.Procedures.allProcedures(ws);
  for (const [lista, tipo] of [[sem, 'procedures_callnoreturn'], [com, 'procedures_callreturn']]) for (const [name, params] of lista) L.push({ kind: 'block', type: tipo, extraState: { name, params }, inputs: Object.fromEntries(params.map((_, i) => ['ARG' + i, num('N', 1).N])) }); return L;
}
export const conta = ws => ws.getAllBlocks(false).filter(b => !b.isShadow() && !b.isInsertionMarker() && b.isEnabled() && b.type !== 'b_inicio').length;

// ---------- atalhos para montar programas em JSON (missões e testes) ----------
export const J = (type, { f, i, d, x } = {}) => ({ type, ...(f && { fields: f }), ...(i && { inputs: Object.fromEntries(Object.entries(i).map(([k, v]) => [k, typeof v === 'number' ? { shadow: { type: 'math_number', fields: { NUM: v } } } : { block: Array.isArray(v) ? fila(v) : v }])) }), ...(x && { extraState: x }), ...(d && { next: { block: d } }) });
export const fila = L => L.reduceRight((d, b) => ({ ...b, ...(d && { next: { block: d } }) }), null);
export const programa = (L, extras = [], variaveis = {}) => ({ blocks: { languageVersion: 0, blocks: [{ ...J('b_inicio', { d: fila(L) || undefined }), x: 40, y: 40, deletable: false }, ...extras] }, ...(Object.keys(variaveis).length && { variables: Object.entries(variaveis).map(([id, name]) => ({ id, name })) }) });

// ---------- tradução para Python ----------
const OPP = { '=': '==', e: 'and', ou: 'or' }, id = s => (s || 'x').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/^(\d)/, '_$1').replace(/^(and|as|def|if|in|is|not|or|for|from|while|pass|return|del|try|with|else|elif|import|global)$/, '$1_') || 'x', menos = t => /^\d+(\.\d+)?$/.test(t) ? '-' + t : `-(${t})`;
export const python = ws => pythonLinhas(ws).map(l => l.t).join('\n');
export function pythonLinhas(ws) {      // cada linha sabe de que bloco veio: { t, id }
  const v = (b, n, vazio = '...') => { const q = b.getInputTargetBlock(n); return q ? ex(q) : vazio; }, par = (b, n) => { const q = b.getInputTargetBlock(n), t = q ? ex(q) : '...'; return q && /^(b_conta|b_compara|b_logica)$/.test(q.type) ? `(${t})` : t; }, F = (b, n) => b.getFieldValue(n);
  const ex = b => { switch (b.type) {
    case 'math_number': return String(F(b, 'NUM')); case 'b_texto': return JSON.stringify(F(b, 'T')); case 'variables_get': return id(b.getField('VAR').getText());
    case 'b_dist': return `distancia("${F(b, 'LADO')}")`; case 'b_cor': return `vejo_cor("${F(b, 'COR')}")`; case 'b_linha': return `linha("${F(b, 'LADO')}")`; case 'b_claridade': return `claridade("${F(b, 'LADO')}")`; case 'b_bateu': return 'bateu()'; case 'b_crono': return 'cronometro()';
    case 'b_compara': case 'b_logica': case 'b_conta': return `${par(b, 'A')} ${OPP[F(b, 'OP')] || F(b, 'OP')} ${par(b, 'B')}`; case 'b_nao': return `not ${par(b, 'A')}`; case 'b_sorteio': return `randint(${v(b, 'A')}, ${v(b, 'B')})`;
    case 'procedures_callreturn': return `${id(b.getProcedureCall())}(${b.arguments_.map((_, i) => v(b, 'ARG' + i)).join(', ')})`; } return '...'; };
  // cada repetição dentro de outra usa a sua letra, sem repetir o nome de uma variável do aluno
  const nomes = new Set(ws.getVariableMap().getAllVariables().map(q => id(q.getName()))), letras = [...'ijkmnpqrst'].filter(l => !nomes.has(l)), letra = b => { let n = 0; for (let p = b.getSurroundParent(); p; p = p.getSurroundParent()) if (p.type === 'b_repete') n++; return letras[n % letras.length]; };
  const corpo = (b, r) => { const L = []; if (!b) return [r + 'pass']; for (; b; b = b.getNextBlock()) L.push(...st(b, r)); return L; }, R = '    ';
  const st = (b, r) => { const L = linhas(b, r); if (L.length) L[0] = { t: L[0], id: b.id }; return L; }, linhas = (b, r) => { const f = n => F(b, n), dentro = n => corpo(b.getInputTargetBlock(n), r + R); switch (b.type) {
    case 'b_andar': return [`${r}andar(${f('DIR') === 'tras' ? menos(v(b, 'CM')) : v(b, 'CM')})`]; case 'b_virar': return [`${r}virar_${f('DIR')}(${v(b, 'GR')})`]; case 'b_motores': return [`${r}ligar_motores(${f('DIR') === 'tras' ? '"tras"' : ''})`]; case 'b_curvar': return [`${r}curvar("${f('DIR')}")`]; case 'b_rodas': return [`${r}rodas(${v(b, 'E')}, ${v(b, 'D')})`]; case 'b_parar': return [r + 'parar()']; case 'b_velocidade': return [`${r}velocidade(${v(b, 'V')})`];
    case 'b_repete': return [`${r}for ${letra(b)} in range(${v(b, 'N')}):`, ...dentro('FAZ')]; case 'b_sempre': return [r + 'while True:', ...dentro('FAZ')]; case 'b_ate': return [`${r}while not ${par(b, 'SE')}:`, ...dentro('FAZ')];
    case 'b_se': return [`${r}if ${v(b, 'SE')}:`, ...dentro('FAZ')]; case 'b_senao': return [`${r}if ${v(b, 'SE')}:`, ...dentro('FAZ'), r + 'else:', ...dentro('NAO')];
    case 'b_espera': return [`${r}esperar(${v(b, 'S')})`]; case 'b_espera_ate': return [`${r}while not ${par(b, 'SE')}:`, r + R + 'pass']; case 'b_zera': return [r + 'zerar_cronometro()'];
    case 'b_farol': return [`${r}farois(${f('LIGA') === 'sim' ? 'True' : 'False'})`]; case 'b_led': return [`${r}luzes("${f('COR')}")`]; case 'b_buzina': return [r + 'buzinar()']; case 'b_nota': return [`${r}nota(${f('NOTA')})`]; case 'b_mostra': return [`${r}mostrar(${v(b, 'V')})`];
    case 'variables_set': return [`${r}${id(b.getField('VAR').getText())} = ${v(b, 'VALUE')}`]; case 'math_change': return [`${r}${id(b.getField('VAR').getText())} += ${v(b, 'DELTA')}`]; case 'procedures_callnoreturn': return [`${r}${id(b.getProcedureCall())}(${b.arguments_.map((_, i) => v(b, 'ARG' + i)).join(', ')})`]; } return []; };
  const T = ws.getTopBlocks(true), S = ['from blokito import *', '']; if (ws.getAllBlocks(false).some(b => b.type === 'b_sorteio')) S.splice(1, 0, 'from random import randint');
  for (const d of T.filter(b => b.type.startsWith('procedures_def'))) { S.push({ t: `def ${id(d.getProcedureDef()[0])}(${d.getProcedureDef()[1].map(id).join(', ')}):`, id: d.id }); const muda = [...new Set(d.getDescendants(false).filter(b => /^(variables_set|math_change)$/.test(b.type)).map(b => id(b.getField('VAR').getText())))].filter(n => !d.getProcedureDef()[1].map(id).includes(n)); if (muda.length) S.push(`${R}global ${muda.join(', ')}`); const c = d.getInputTargetBlock('STACK'); if (c || d.type === 'procedures_defnoreturn') S.push(...corpo(c, R)); if (d.type === 'procedures_defreturn') S.push(`${R}return ${v(d, 'RETURN')}`); S.push(''); }
  const i = T.find(b => b.type === 'b_inicio'); if (i?.getNextBlock()) S.push(...corpo(i.getNextBlock(), '')); return S.map(l => typeof l === 'string' ? { t: l } : l);
}
