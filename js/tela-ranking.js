// A tela do ranking: pódio com o carrinho de cada um, lista e turmas. Atualiza sozinha, para poder ficar no telão durante a aula.
import { lista, turmas } from './ranking.js';
const CADA = 7000, calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
export function telaRanking({ cria, S, salva, toca, antesDeLer }) {
  const R = document.querySelector('#ranking'), q = s => R.querySelector(s); let vez = 0, rel = 0, ult = '', turma = '';
  const carro = k => { const i = cria('i', { className: 'carrinho' }); k = (k || 0) % 8; i.style.backgroundPosition = `${k % 4 / 3 * 100}% ${(k >> 2) * 100}%`; return i; }, pts = n => n.toLocaleString('pt-BR');
  const selo = (t, c) => { const s = q('#r-vivo'); s.textContent = t; s.className = 'selo ' + c; }, sou = p => p.n.toLowerCase() === S.comp.nome.toLowerCase() && (!p.t || p.t === S.comp.turma);
  function abas(T) {
    const N = q('#r-turmas'), L = T.length > 1 ? [...T, '*'] : T; if (!L.includes(turma)) turma = L.includes(S.comp.turma) ? S.comp.turma : L[0] || ''; if (N.dataset.l !== L.join('|')) { N.dataset.l = L.join('|'); N.replaceChildren(...L.map(t => cria('button', { role: 'tab', textContent: t === '*' ? 'Todas' : t, value: t, onclick: () => { toca(); turma = t; ult = ''; le(); } }))); }
    for (const b of N.children) b.setAttribute('aria-selected', b.value === turma); N.hidden = !L.length;
  }
  function desenha(L, aviso) {      // L: { n: nome, p: pontos, c: programas, k: pintura, t: turma }
    const nova = JSON.stringify([turma, L, aviso]); if (nova === ult) return; const de = new Map(); if (ult) for (const e of R.querySelectorAll('[data-k]')) de.set(e.dataset.k, e.getBoundingClientRect()); const primeira = !ult; ult = nova; const todas = turma === '*', chave = p => (p.t || '') + '/' + p.n, sub = p => todas ? p.t : `${p.c} ${p.c === 1 ? 'programa' : 'programas'}`;
    q('#podio').replaceChildren(...[0, 1, 2].map(i => { const p = L[i], e = cria('div', { className: `degrau d${i + 1}${p && sou(p) ? ' eu' : ''}` }, ...(p ? [carro(p.k)] : []), cria('div', { className: 'bloco' }, cria('b', { textContent: i + 1 }), ...(p ? [cria('span', { textContent: p.n }), cria('em', { textContent: pts(p.p) }), ...(todas ? [cria('small', { textContent: p.t })] : [])] : [cria('span', { className: 'vago', textContent: 'vago' })]))); if (p) e.dataset.k = chave(p); return e; }));
    const O = q('#r-lista'); O.replaceChildren(...L.slice(3).map((p, i) => { const e = cria('li', { className: sou(p) ? 'eu' : '' }, cria('i', { textContent: i + 4 }), carro(p.k), cria('span', {}, p.n, cria('small', { textContent: sub(p) })), cria('b', { textContent: pts(p.p) })); e.dataset.k = chave(p); return e; })); O.hidden = L.length < 4; O.start = 4; R.classList.toggle('cheio', L.length > 3); O.classList.toggle('dupla', L.length > 11);
    const m = q('#r-msg'); m.textContent = aviso || (L.length ? '' : 'Ninguém desta turma jogou ainda. O primeiro lugar está vago.'); m.hidden = !m.textContent;
    if (primeira || calmo) return; for (const e of R.querySelectorAll('[data-k]')) { const a = de.get(e.dataset.k), b = e.getBoundingClientRect(); if (!a) e.animate([{ opacity: 0, transform: 'scale(.8)' }, {}], { duration: 500, easing: 'ease-out' }); else if (Math.abs(a.top - b.top) > 2 || Math.abs(a.left - b.left) > 2) e.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)`, zIndex: 2 }, { transform: 'none', zIndex: 2 }], { duration: 900, easing: 'cubic-bezier(.3, 1.2, .4, 1)' }); }
  }
  const local = aviso => { abas([]); desenha(S.comp.placar.map(q => ({ ...q })), aviso); };
  async function le() {
    const v = ++vez; clearTimeout(rel); if (S.comp.turmas.length) abas(S.comp.turmas); await antesDeLer(); const T = await turmas(); if (v !== vez) return; if (T) { S.comp.turmas = T; salva(); }
    if (T && !T.length) { selo('', ''); local(S.comp.placar.length ? 'Placar deste aparelho.' : 'Ninguém jogou neste aparelho ainda.'); return; }
    let L = null; if (T) { abas(T); L = await lista(turma === '*' ? '' : turma).catch(() => null); if (v !== vez) return; }
    if (L) { selo('ao vivo', 'vivo'); desenha(L.map(q => ({ n: q.nome, p: q.pontos, c: q.programas, k: q.pintura, t: q.turma }))); } else { selo('sem internet', 'fora'); if (!ult) local('Sem internet agora. Este é o placar deste aparelho.'); }
    const de_novo = () => { if (v !== vez) return; if (document.hidden) rel = setTimeout(de_novo, 1500); else le(); }; rel = setTimeout(de_novo, CADA);
  }
  return { abre() { ult = ''; turma = S.comp.turma; selo('', ''); q('#r-lista').replaceChildren(); q('#podio').replaceChildren(); q('#r-msg').hidden = q('#r-lista').hidden = true; q('#r-turmas').hidden = !S.comp.turmas.length; R.scrollTop = 0; le(); }, fecha() { vez++; clearTimeout(rel); } };
}
