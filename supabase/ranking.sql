-- ═══════════════════════════════════════════════════════════════════
--  Blokito: ranking da competição por turma (Supabase)
--
--  Como usar: no painel do Supabase, abra "SQL Editor", cole este
--  arquivo inteiro e clique em "Run". Pode rodar de novo sem perder
--  nada.
--
--  Pode ficar no mesmo projeto de outro jogo: tudo aqui começa com
--  "blokito_". A única tabela dividida é "professores", com os
--  e-mails de quem pode corrigir e apagar. Se ela já existe, fica
--  como está.
-- ═══════════════════════════════════════════════════════════════════

-- ─── Turmas: criadas pelo professor na área do professor ───
create table if not exists public.blokito_turmas (
  nome      text primary key check (char_length(nome) between 1 and 24),
  criada_em timestamptz not null default now()
);

-- ─── A melhor partida de cada aluno ───
create table if not exists public.blokito_ranking (
  id         bigint generated always as identity primary key,
  turma      text not null references public.blokito_turmas (nome) on update cascade on delete cascade,
  nome       text not null check (char_length(nome) between 2 and 14),
  nome_chave text not null,                               -- sem maiúsculas nem acentos, para "João" e "joao" serem o mesmo aluno
  pontos     integer not null check (pontos between 1 and 1000000),
  programas  integer not null check (programas between 0 and 2000),
  pintura    smallint not null default 0 check (pintura between 0 and 30),   -- a cor do Blokito de quem jogou
  partidas   integer not null default 1,
  feito_em   timestamptz not null default now(),          -- quando fez a melhor partida
  jogou_em   timestamptz not null default now(),          -- a última vez que jogou
  unique (turma, nome_chave)
);
create index if not exists blokito_ranking_ordem on public.blokito_ranking (turma, pontos desc, feito_em);

create table if not exists public.professores (email text primary key);

-- ─── Segurança ───
-- Quem joga só LÊ o ranking. Para mandar pontos existe uma única porta:
-- a função blokito_enviar, que confere tudo.
alter table public.blokito_turmas  enable row level security;
alter table public.blokito_ranking enable row level security;
alter table public.professores     enable row level security;

drop policy if exists "blokito: todos veem as turmas" on public.blokito_turmas;
create policy "blokito: todos veem as turmas" on public.blokito_turmas for select to anon, authenticated using (true);
drop policy if exists "blokito: todos veem o ranking" on public.blokito_ranking;
create policy "blokito: todos veem o ranking" on public.blokito_ranking for select to anon, authenticated using (true);

revoke all on public.blokito_turmas, public.blokito_ranking, public.professores from anon, authenticated;
grant select on public.blokito_turmas, public.blokito_ranking to anon, authenticated;

-- ─── Funções de apoio ───
create or replace function public.blokito_limpa(t text) returns text
language sql immutable set search_path = public as $$
  select btrim(regexp_replace(coalesce(t, ''), '\s+', ' ', 'g'));
$$;
create or replace function public.blokito_chave(t text) returns text
language sql immutable set search_path = public as $$
  select translate(lower(blokito_limpa(t)), 'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn');
$$;

-- ─── Fim da partida: guarda só a MELHOR de cada aluno e devolve o lugar na turma ───
create or replace function public.blokito_enviar(p_turma text, p_nome text, p_pontos integer, p_programas integer, p_pintura integer default 0)
returns json language plpgsql security definer set search_path = public as $$
declare
  v_nome  text := blokito_limpa(p_nome);
  v_chave text := blokito_chave(p_nome);
  v_novo  boolean;
  r       blokito_ranking;
begin
  if not exists (select 1 from blokito_turmas where nome = p_turma) then raise exception 'Esta turma não existe mais.'; end if;
  if char_length(v_nome) not between 2 and 14 then raise exception 'O nome deve ter de 2 a 14 letras.'; end if;
  if p_pontos is null or p_programas is null or p_pontos < 1 or p_programas not between 0 and 2000
     or p_pontos > 500 * p_programas + 200 then raise exception 'Pontuação inválida.'; end if;      -- um programa nunca vale mais de 500
  v_novo := not exists (select 1 from blokito_ranking where turma = p_turma and nome_chave = v_chave);
  if v_novo and (select count(*) from blokito_ranking where turma = p_turma) >= 200 then raise exception 'A turma está cheia.'; end if;
  if (select count(*) from blokito_ranking where jogou_em > now() - interval '1 minute') >= 300 then raise exception 'Aguarde um pouco antes de enviar de novo.'; end if;

  insert into blokito_ranking as b (turma, nome, nome_chave, pontos, programas, pintura)
  values (p_turma, v_nome, v_chave, p_pontos, p_programas, greatest(0, least(30, coalesce(p_pintura, 0))))
  on conflict (turma, nome_chave) do update set
    pontos    = greatest(b.pontos, excluded.pontos),
    programas = case when excluded.pontos > b.pontos then excluded.programas else b.programas end,
    feito_em  = case when excluded.pontos > b.pontos then now() else b.feito_em end,
    pintura   = excluded.pintura,
    partidas  = b.partidas + 1,
    jogou_em  = now()
  returning * into r;

  return json_build_object('nome', r.nome, 'pontos', r.pontos,
    'lugar', (select count(*) + 1 from blokito_ranking b where b.turma = r.turma and (b.pontos > r.pontos or b.pontos = r.pontos and (b.feito_em, b.id) < (r.feito_em, r.id))),
    'total', (select count(*) from blokito_ranking b where b.turma = r.turma));
end $$;

-- ─── Funções do professor: só funcionam para quem entrou com um e-mail da tabela "professores" ───
create or replace function public.blokito_professor() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from professores where lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
create or replace function public.blokito_so_professor() returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not blokito_professor() then raise exception 'Apenas o professor pode fazer isso.'; end if;
end $$;

create or replace function public.blokito_criar_turma(p_nome text) returns void
language plpgsql security definer set search_path = public as $$
declare v text := blokito_limpa(p_nome);
begin
  perform blokito_so_professor();
  if char_length(v) not between 1 and 24 then raise exception 'O nome da turma deve ter até 24 letras.'; end if;
  if exists (select 1 from blokito_turmas where lower(nome) = lower(v)) then raise exception 'Já existe uma turma com esse nome.'; end if;
  insert into blokito_turmas (nome) values (v);
end $$;

create or replace function public.blokito_renomear_turma(p_antigo text, p_novo text) returns void
language plpgsql security definer set search_path = public as $$
declare v text := blokito_limpa(p_novo);
begin
  perform blokito_so_professor();
  if char_length(v) not between 1 and 24 then raise exception 'O nome da turma deve ter até 24 letras.'; end if;
  if exists (select 1 from blokito_turmas where lower(nome) = lower(v) and nome <> p_antigo) then raise exception 'Já existe uma turma com esse nome.'; end if;
  update blokito_turmas set nome = v where nome = p_antigo;
end $$;

create or replace function public.blokito_apagar_turma(p_nome text) returns void      -- apaga também os pontos da turma
language plpgsql security definer set search_path = public as $$
begin
  perform blokito_so_professor();
  delete from blokito_turmas where nome = p_nome;
end $$;

create or replace function public.blokito_zerar(p_turma text) returns void             -- a turma fica, os pontos saem
language plpgsql security definer set search_path = public as $$
begin
  perform blokito_so_professor();
  delete from blokito_ranking where turma = p_turma;
end $$;

create or replace function public.blokito_renomear(p_id bigint, p_nome text) returns void
language plpgsql security definer set search_path = public as $$
declare v text := blokito_limpa(p_nome);
begin
  perform blokito_so_professor();
  if char_length(v) not between 2 and 14 then raise exception 'O nome deve ter de 2 a 14 letras.'; end if;
  if exists (select 1 from blokito_ranking a join blokito_ranking b on b.turma = a.turma and b.id <> a.id where a.id = p_id and b.nome_chave = blokito_chave(v)) then raise exception 'Já existe alguém com esse nome na turma.'; end if;
  update blokito_ranking set nome = v, nome_chave = blokito_chave(v) where id = p_id;
end $$;

create or replace function public.blokito_apagar(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform blokito_so_professor();
  delete from blokito_ranking where id = p_id;
end $$;

revoke all on function public.blokito_limpa(text), public.blokito_chave(text), public.blokito_enviar(text, text, integer, integer, integer),
  public.blokito_professor(), public.blokito_so_professor(), public.blokito_criar_turma(text), public.blokito_renomear_turma(text, text),
  public.blokito_apagar_turma(text), public.blokito_zerar(text), public.blokito_renomear(bigint, text), public.blokito_apagar(bigint)
  from public, anon, authenticated;
grant execute on function public.blokito_enviar(text, text, integer, integer, integer) to anon, authenticated;
grant execute on function public.blokito_professor(), public.blokito_criar_turma(text), public.blokito_renomear_turma(text, text),
  public.blokito_apagar_turma(text), public.blokito_zerar(text), public.blokito_renomear(bigint, text), public.blokito_apagar(bigint) to authenticated;

-- ─── A primeira turma, para o ranking já funcionar. Troque o nome e crie as outras na área do professor. ───
insert into public.blokito_turmas (nome) select 'Minha turma' where not exists (select 1 from public.blokito_turmas);

-- Só em um projeto NOVO do Supabase: crie seu usuário em Authentication → Users e rode esta linha com o mesmo e-mail:
--   insert into public.professores (email) values ('SEU-EMAIL@exemplo.com') on conflict do nothing;

notify pgrst, 'reload schema';
