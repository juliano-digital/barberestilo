-- Barberestilo: design visual e navegação editáveis no CMS.
-- Execute manualmente no SQL Editor do Supabase APÓS as migrations de agenda e CMS.
-- Esta migration não é aplicada automaticamente nem sobrescreve conteúdo existente.

begin;

-- Cria a estrutura CMS apenas se ainda não existir; a instalação pode já ter aplicado
-- a migration CMS sem registrar seu nome no histórico remoto.
create table if not exists public.site_sections (
  section_key text primary key check (section_key ~ '^[a-z0-9][a-z0-9._-]{1,99}$'),
  page_key text not null check (page_key ~ '^[a-z0-9][a-z0-9_-]{1,39}$'),
  label text not null check (length(trim(label)) between 1 and 100),
  eyebrow text not null default '' check (length(eyebrow) <= 160),
  title text not null default '' check (length(title) <= 180),
  highlight text not null default '' check (length(highlight) <= 180),
  subtitle text not null default '' check (length(subtitle) <= 240),
  body text not null default '' check (length(body) <= 5000),
  secondary_title text not null default '' check (length(secondary_title) <= 180),
  secondary_body text not null default '' check (length(secondary_body) <= 3000),
  tertiary_title text not null default '' check (length(tertiary_title) <= 180),
  tertiary_body text not null default '' check (length(tertiary_body) <= 3000),
  image_url text,
  image_alt text not null default '' check (length(image_alt) <= 240),
  cta_label text not null default '' check (length(cta_label) <= 80),
  cta_url text not null default '' check (length(cta_url) <= 500),
  secondary_cta_label text not null default '' check (length(secondary_cta_label) <= 80),
  secondary_cta_url text not null default '' check (length(secondary_cta_url) <= 500),
  meta_title text not null default '' check (length(meta_title) <= 70),
  meta_description text not null default '' check (length(meta_description) <= 180),
  sort_order integer not null default 0,
  is_published boolean not null default true,
  design jsonb not null default '{}'::jsonb,
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

alter table public.site_sections
  add column if not exists design jsonb not null default '{}'::jsonb,
  add column if not exists settings jsonb not null default '{}'::jsonb;

-- Repara apenas valores nulos; qualquer personalização já gravada é preservada.
update public.site_sections set design = '{}'::jsonb where design is null;
update public.site_sections set settings = '{}'::jsonb where settings is null;
alter table public.site_sections
  alter column design set default '{}'::jsonb,
  alter column design set not null,
  alter column settings set default '{}'::jsonb,
  alter column settings set not null;

do $$
begin
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conrelid = 'public.site_sections'::regclass and conname = 'site_sections_design_object'
  ) then
    alter table public.site_sections
      add constraint site_sections_design_object check (jsonb_typeof(design) = 'object');
  end if;
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conrelid = 'public.site_sections'::regclass and conname = 'site_sections_settings_object'
  ) then
    alter table public.site_sections
      add constraint site_sections_settings_object check (jsonb_typeof(settings) = 'object');
  end if;
end;
$$;

create index if not exists site_sections_published_order
  on public.site_sections (page_key, is_published, sort_order);

create or replace function public.admin_touch_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  new.updated_by := (select auth.uid());
  return new;
end;
$$;
revoke all on function public.admin_touch_updated_at() from public, anon, authenticated;

drop trigger if exists site_sections_touch_updated_at on public.site_sections;
create trigger site_sections_touch_updated_at
  before update on public.site_sections
  for each row execute function public.admin_touch_updated_at();

alter table public.site_sections enable row level security;
do $$
begin
  if not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname = 'public' and tablename = 'site_sections'
      and policyname = 'Public reads published site sections'
  ) then
    create policy "Public reads published site sections"
      on public.site_sections for select to anon, authenticated
      using (is_published);
  end if;
  if not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname = 'public' and tablename = 'site_sections'
      and policyname = 'Admins manage site sections'
  ) then
    create policy "Admins manage site sections"
      on public.site_sections for all to authenticated
      using ((select public.agenda_is_admin()))
      with check ((select public.agenda_is_admin()));
  end if;
end;
$$;

revoke all on public.site_sections from public, anon, authenticated;
grant select (
  section_key, page_key, label, eyebrow, title, highlight, subtitle, body,
  secondary_title, secondary_body, tertiary_title, tertiary_body,
  image_url, image_alt, cta_label, cta_url, secondary_cta_label,
  secondary_cta_url, meta_title, meta_description, sort_order, is_published,
  design, settings
) on public.site_sections to anon, authenticated;
grant insert, update, delete on public.site_sections to authenticated;

-- Entrada necessária para a navbar configurável. ON CONFLICT DO NOTHING preserva
-- o conteúdo e os ajustes que o estabelecimento já tenha salvo.
insert into public.site_sections (
  section_key, page_key, label, sort_order, is_published, design, settings
) values (
  'layout.navigation',
  'layout',
  'Navbar — desktop e mobile',
  2,
  true,
  '{}'::jsonb,
  '{"items":[{"id":"home","desktopLabel":"Início","mobileLabel":"Início","href":"/","icon":"House","showDesktop":true,"showMobile":true,"sortOrder":10},{"id":"services","desktopLabel":"Serviços","mobileLabel":"Serviços","href":"/servicos","icon":"Scissors","showDesktop":true,"showMobile":true,"sortOrder":20},{"id":"professionals","desktopLabel":"Profissionais","mobileLabel":"Equipe","href":"/profissionais","icon":"UsersRound","showDesktop":true,"showMobile":true,"sortOrder":30},{"id":"about","desktopLabel":"A Barberestilo","mobileLabel":"Sobre","href":"/sobre","icon":"Info","showDesktop":true,"showMobile":true,"sortOrder":40},{"id":"contact","desktopLabel":"Contato","mobileLabel":"Contato","href":"/contato","icon":"Phone","showDesktop":true,"showMobile":true,"sortOrder":50}]}'::jsonb
)
on conflict (section_key) do nothing;

commit;
