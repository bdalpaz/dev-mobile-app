-- Rota Map — banco no Supabase.
--
-- Como usar: no painel do Supabase, abra SQL Editor > New query, cole este
-- arquivo inteiro e clique em Run. Pode rodar de novo sem medo: o script
-- recria as regras e não duplica os dados de exemplo.
--
-- Quem usa o app cria uma conta com e-mail e senha pela tela de cadastro.
-- Contas logadas usam o papel `authenticated` do Postgres; quem não entrou
-- usa `anon`. Administradores (a equipe da prefeitura) são contas comuns com
-- `admin = true` na tabela `perfis`; veja o fim deste arquivo.

-- ---------------------------------------------------------------------------
-- Protocolo: AAAA-NNNN, gerado pelo banco para que dois celulares enviando ao
-- mesmo tempo nunca recebam o mesmo número.
-- ---------------------------------------------------------------------------

create sequence if not exists public.protocolo_seq start 482;

-- Fica no schema `private`, que a API do Supabase não expõe: o valor padrão da
-- coluna chama a função com o papel de quem insere (por isso o EXECUTE), mas
-- ninguém consegue chamá-la direto para gastar números.
create schema if not exists private;

create or replace function private.proximo_protocolo()
returns text
language sql
volatile
security definer
set search_path = ''
as $$
  select to_char(now() at time zone 'America/Sao_Paulo', 'YYYY')
    || '-' || lpad(nextval('public.protocolo_seq')::text, 4, '0');
$$;

revoke all on function private.proximo_protocolo() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.proximo_protocolo() to authenticated;

-- ---------------------------------------------------------------------------
-- Perfis: nome e telefone do cadastro e a marca de administrador. Uma linha
-- por conta, criada pelo próprio banco quando a conta nasce.
-- ---------------------------------------------------------------------------

create table if not exists public.perfis (
  id        uuid primary key references auth.users (id) on delete cascade,
  nome      text not null default '' check (char_length(nome) <= 120),
  telefone  text not null default '' check (char_length(telefone) <= 30),
  -- Cópia do e-mail da conta, só para achar a pessoa no Table Editor.
  email     text not null default '',
  admin     boolean not null default false,
  criado_em timestamptz not null default now()
);

-- Para bancos criados antes da coluna de e-mail.
alter table public.perfis add column if not exists email text not null default '';

alter table public.perfis enable row level security;

-- Cada pessoa só lê o próprio perfil. Ninguém altera pelo app: nem o nome,
-- nem (principalmente) a marca de administrador.
revoke all on public.perfis from anon, authenticated;
grant select on public.perfis to authenticated;

drop policy if exists "perfis: cada pessoa vê o seu" on public.perfis;
create policy "perfis: cada pessoa vê o seu"
  on public.perfis for select
  to authenticated
  using (id = (select auth.uid()));

-- O app manda nome e telefone junto com o cadastro (options.data do signUp);
-- o Supabase guarda em raw_user_meta_data e este gatilho copia para o perfil.
create or replace function private.criar_perfil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfis (id, nome, telefone, email)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'nome', ''), 120),
    left(coalesce(new.raw_user_meta_data ->> 'telefone', ''), 30),
    coalesce(new.email, '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Quem dispara o gatilho é o serviço de login do Supabase (supabase_auth_admin).
revoke all on function private.criar_perfil() from public, anon, authenticated;
grant usage on schema private to supabase_auth_admin;
grant execute on function private.criar_perfil() to supabase_auth_admin;

drop trigger if exists criar_perfil_ao_cadastrar on auth.users;
create trigger criar_perfil_ao_cadastrar
  after insert on auth.users
  for each row execute function private.criar_perfil();

-- Contas criadas antes do gatilho (inclusive as anônimas dos testes) ganham
-- um perfil vazio, para o app não tropeçar na falta dele.
insert into public.perfis (id, nome, telefone, email)
select id, coalesce(raw_user_meta_data ->> 'nome', ''), coalesce(raw_user_meta_data ->> 'telefone', ''),
       coalesce(email, '')
from auth.users
on conflict (id) do update set email = excluded.email
  where public.perfis.email = '';

-- Usada pelas regras abaixo. Security definer para ler o perfil sem depender
-- da regra de leitura dele, e em `private` para não virar rota da API.
create or replace function private.eh_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select admin from public.perfis where id = auth.uid()), false);
$$;

revoke all on function private.eh_admin() from public, anon;
grant execute on function private.eh_admin() to authenticated;

-- ---------------------------------------------------------------------------
-- Denúncias
--
-- A situação não é guardada: sai das datas. Quem atualiza o andamento são os
-- administradores, pelo próprio app (tela de detalhes da denúncia): eles só
-- podem preencher ou limpar vistoria_em, obra_iniciada_em e obra_concluida_em.
-- ---------------------------------------------------------------------------

create table if not exists public.denuncias (
  id               bigint generated by default as identity primary key,
  protocolo        text not null unique default private.proximo_protocolo(),
  autor            uuid default auth.uid() references auth.users (id) on delete set null,
  problema         text not null check (char_length(btrim(problema)) between 1 and 120),
  rua              text not null check (char_length(btrim(rua)) between 1 and 120),
  numero           text not null check (char_length(btrim(numero)) between 1 and 20),
  complemento      text check (char_length(complemento) <= 60),
  bairro           text not null check (bairro in (
                     'Água Santa', 'Alvorada', 'Araras', 'Bela Vista', 'Bom Pastor',
                     'Centro', 'Efapi', 'Jardim Itália', 'Presidente Médici', 'São Cristóvão')),
  latitude         double precision not null check (latitude between -90 and 90),
  longitude        double precision not null check (longitude between -180 and 180),
  descricao        text not null default '' check (char_length(descricao) <= 1000),
  -- Caminho do arquivo no bucket `fotos` (ex.: "<autor>/1733850000000.jpg").
  foto_path        text check (char_length(foto_path) <= 200),
  vistoria_em      date,
  obra_iniciada_em date,
  obra_concluida_em date,
  criada_em        timestamptz not null default now()
);

-- Para bancos criados pela primeira versão deste script, que tinha a função
-- em `public`.
alter table public.denuncias alter column protocolo set default private.proximo_protocolo();
drop function if exists public.proximo_protocolo();

-- As etapas seguem a ordem: não há obra sem vistoria nem conclusão sem obra.
alter table public.denuncias drop constraint if exists denuncias_etapas_em_ordem;
alter table public.denuncias add constraint denuncias_etapas_em_ordem check (
  (obra_iniciada_em is null or vistoria_em is not null)
  and (obra_concluida_em is null or obra_iniciada_em is not null)
);

create index if not exists denuncias_criada_em_idx on public.denuncias (criada_em desc);
create index if not exists denuncias_autor_idx on public.denuncias (autor);

alter table public.denuncias enable row level security;

-- Permissões explícitas: o Supabase está deixando de dar acesso automático às
-- tabelas novas. Inserir só nas colunas que o formulário preenche — protocolo,
-- autor e datas do andamento ficam por conta do banco e da prefeitura.
-- Alterar, só as datas do andamento; a regra abaixo limita isso aos admins.
revoke all on public.denuncias from anon, authenticated;
grant select on public.denuncias to anon, authenticated;
grant insert (problema, rua, numero, complemento, bairro, latitude, longitude, descricao, foto_path)
  on public.denuncias to authenticated;
grant update (vistoria_em, obra_iniciada_em, obra_concluida_em)
  on public.denuncias to authenticated;

drop policy if exists "denuncias: qualquer pessoa vê o mapa" on public.denuncias;
create policy "denuncias: qualquer pessoa vê o mapa"
  on public.denuncias for select
  to anon, authenticated
  using (true);

-- Só conta com cadastro registra (as anônimas da versão anterior, não). A foto,
-- se houver, precisa estar na pasta da própria pessoa no bucket.
drop policy if exists "denuncias: cada pessoa registra em nome próprio" on public.denuncias;
create policy "denuncias: cada pessoa registra em nome próprio"
  on public.denuncias for insert
  to authenticated
  with check (
    autor = (select auth.uid())
    and coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
    and (foto_path is null or foto_path like (select auth.uid())::text || '/%')
  );

drop policy if exists "denuncias: admins atualizam o andamento" on public.denuncias;
create policy "denuncias: admins atualizam o andamento"
  on public.denuncias for update
  to authenticated
  using ((select private.eh_admin()))
  with check ((select private.eh_admin()));

-- Sem política de delete: ninguém apaga pelo app.

-- Atualização ao vivo: denúncia nova ou andamento atualizado aparece nos
-- outros celulares sem recarregar.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'denuncias'
  ) then
    alter publication supabase_realtime add table public.denuncias;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Fotos: bucket público para leitura (o mapa é público); cada pessoa só envia
-- arquivos para a pasta com o próprio id. Até 5 MB, só imagens.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/heic'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "fotos: cada pessoa envia na própria pasta" on storage.objects;
create policy "fotos: cada pessoa envia na própria pasta"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'fotos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
  );

-- ---------------------------------------------------------------------------
-- Dados de exemplo: as seis denúncias da maquete, sem autor (são "de outras
-- pessoas" para qualquer aparelho). Rodar de novo não duplica.
-- ---------------------------------------------------------------------------

insert into public.denuncias
  (protocolo, autor, problema, rua, numero, bairro, latitude, longitude, descricao,
   vistoria_em, obra_iniciada_em, obra_concluida_em, criada_em)
values
  ('2026-0481', null, 'Falta de rampa', 'Rua Marechal Deodoro', '1991', 'Centro',
   -27.1002, -52.6145,
   'Esquina sem rampa de acesso. Cadeirantes precisam descer na pista para atravessar.',
   '2026-10-15', '2026-10-18', null, '2026-10-12 10:00-03'),
  ('2026-0477', null, 'Calçada obstruída', 'Avenida Getúlio Vargas', '420', 'Centro',
   -27.1023, -52.6151,
   'Mesas de bar ocupam toda a largura da calçada em frente ao número 420.',
   null, null, null, '2026-10-09 10:00-03'),
  ('2026-0459', null, 'Piso tátil interrompido', 'Rua Nereu Ramos', '877', 'Bela Vista',
   -27.0791, -52.6193,
   'Piso tátil terminava antes do ponto de ônibus, sem sinalização de alerta.',
   '2026-10-04', '2026-10-07', '2026-10-14', '2026-10-02 10:00-03'),
  ('2026-0433', null, 'Semáforo sem sinal sonoro', 'Rua Benjamin Constant', '150', 'Alvorada',
   -27.0981, -52.6110,
   'Travessia movimentada sem aviso sonoro para pessoas com deficiência visual.',
   null, null, null, '2026-09-28 10:00-03'),
  ('2026-0418', null, 'Vaga PCD irregular', 'Rua Quintino Bocaiúva', '63', 'Araras',
   -27.0994, -52.6236,
   'Vaga reservada sem demarcação no piso e sem placa de identificação.',
   '2026-09-24', '2026-09-29', '2026-10-06', '2026-09-21 10:00-03'),
  ('2026-0402', null, 'Buraco na calçada', 'Rua Florianópolis', '1240', 'Bom Pastor',
   -27.1069, -52.5975,
   'Afundamento de cerca de 30 cm no meio do trecho, sem isolamento.',
   '2026-09-22', '2026-10-10', null, '2026-09-17 10:00-03')
on conflict (protocolo) do nothing;

-- ---------------------------------------------------------------------------
-- Como tornar uma conta administradora
--
-- 1. Crie a conta normalmente pela tela de cadastro do app.
-- 2. No Table Editor, abra a tabela `perfis`, ache a linha pelo e-mail e mude
--    a coluna `admin` para TRUE. Ou rode no SQL Editor, trocando o e-mail:
--
--   update public.perfis set admin = true where email = 'prefeitura@exemplo.com';
--
-- 3. No app, saia e entre de novo (ou feche e abra). A tela de detalhes de cada
--    denúncia passa a mostrar os botões de andamento.
-- ---------------------------------------------------------------------------
