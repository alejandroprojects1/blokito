// Ranking das turmas: a conversa com o banco (Supabase). As regras e a segurança estão em supabase/ranking.sql.
// A chave é a pública ("publishable"): ela só deixa ler o ranking e mandar pontos. Nunca coloque aqui a chave secreta.
// Sem internet, ou se o banco ainda não foi preparado, o jogo continua com o placar guardado no aparelho.
export const BANCO = { url: 'https://gfooxeqeapcupqgqyasl.supabase.co', chave: 'sb_publishable_TQVwCQadH9Xq8xP3qqA0xQ_Yk55mlYs' };

export async function pede(caminho, { metodo = 'GET', corpo, token } = {}) {      // erro com .status: o banco respondeu e recusou. Sem .status: não deu para falar com ele
  const c = new AbortController(), t = setTimeout(() => c.abort(), 9000); let r, x;
  try { r = await fetch(BANCO.url + caminho, { method: metodo, headers: { apikey: BANCO.chave, 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) }, body: corpo && JSON.stringify(corpo), signal: c.signal }); x = await r.text(); } catch { throw new Error('Sem internet agora.'); } finally { clearTimeout(t); }
  let d = null; try { d = x ? JSON.parse(x) : null; } catch { d = null; } if (!r.ok) { const e = new Error(d?.message || d?.msg || 'O banco respondeu com erro ' + r.status + '.'); if (r.status < 500) e.status = r.status; throw e; } return d;
}
const ordem = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' }).compare; let T = null, visto = 0;
export async function turmas(novo) {      // nomes das turmas. [] = o ranking não foi preparado. null = sem internet
  if (T && !novo && performance.now() - visto < 45000) return T; try { T = (await pede('/rest/v1/blokito_turmas?select=nome')).map(q => q.nome).sort(ordem); } catch (e) { if (!e.status) return null; T = []; } visto = performance.now(); return T;
}
export const lista = (turma, campos = 'nome,turma,pontos,programas,pintura') => pede(`/rest/v1/blokito_ranking?select=${campos}${turma ? '&turma=eq.' + encodeURIComponent(turma) : ''}&order=pontos.desc,feito_em.asc,id.asc&limit=300`);
export const envia = p => pede('/rest/v1/rpc/blokito_enviar', { metodo: 'POST', corpo: { p_turma: p.turma, p_nome: p.nome, p_pontos: p.pontos, p_programas: p.programas, p_pintura: p.pintura } });      // devolve { nome, pontos, lugar, total }
