-- Barberestilo: CMS e administração de catálogo.
-- Execute manualmente no SQL Editor do Supabase APÓS as duas migrations de agenda existentes.
-- Esta migration NÃO foi aplicada ao projeto remoto.
-- Não cria preços, contatos, horários, profissionais, depoimentos ou outros dados comerciais fictícios.

-- Campos administráveis do catálogo, sem apagar nem alterar snapshots de reservas existentes.
alter table public.agenda_services
  add column if not exists category text not null default ''
    check (length(trim(category)) <= 80),
  add column if not exists benefits text[] not null default '{}',
  add column if not exists image_url text,
  add column if not exists sort_order integer not null default 0;

alter table public.agenda_barbers
  add column if not exists bio text not null default '',
  add column if not exists specialties text[] not null default '{}',
  add column if not exists experience_label text not null default '',
  add column if not exists photo_url text,
  add column if not exists sort_order integer not null default 0;

alter table public.agenda_settings
  add column if not exists logo_url text,
  add column if not exists brand_tagline text not null default ''
    check (length(trim(brand_tagline)) <= 120);

create index if not exists agenda_services_public_order
  on public.agenda_services (active, sort_order, name);
create index if not exists agenda_barbers_public_order
  on public.agenda_barbers (active, sort_order, name);

-- Textos estruturados por página/seção. O conteúdo é texto simples (não HTML),
-- evitando execução de markup fornecido pelo painel.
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
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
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

drop trigger if exists agenda_settings_touch_updated_at on public.agenda_settings;
create trigger agenda_settings_touch_updated_at
  before update on public.agenda_settings
  for each row execute function public.admin_touch_updated_at();

alter table public.site_sections enable row level security;
drop policy if exists "Public reads published site sections" on public.site_sections;
drop policy if exists "Admins manage site sections" on public.site_sections;
create policy "Public reads published site sections"
  on public.site_sections for select to anon, authenticated
  using (is_published);
create policy "Admins manage site sections"
  on public.site_sections for all to authenticated
  using ((select public.agenda_is_admin()))
  with check ((select public.agenda_is_admin()));
revoke all on public.site_sections from public, anon, authenticated;
grant select (
  section_key, page_key, label, eyebrow, title, highlight, subtitle, body,
  secondary_title, secondary_body, tertiary_title, tertiary_body,
  image_url, image_alt, cta_label, cta_url, secondary_cta_label,
  secondary_cta_url, meta_title, meta_description, sort_order, is_published
) on public.site_sections to anon, authenticated;
grant insert, update, delete on public.site_sections to authenticated;

-- Administradores podem gerenciar catálogo; visitantes continuam vendo somente itens ativos.
drop policy if exists "Admins manage agenda services" on public.agenda_services;
drop policy if exists "Admins manage agenda barbers" on public.agenda_barbers;
create policy "Admins manage agenda services"
  on public.agenda_services for all to authenticated
  using ((select public.agenda_is_admin()))
  with check ((select public.agenda_is_admin()));
create policy "Admins manage agenda barbers"
  on public.agenda_barbers for all to authenticated
  using ((select public.agenda_is_admin()))
  with check ((select public.agenda_is_admin()));
revoke insert, update, delete on public.agenda_services, public.agenda_barbers from public, anon, authenticated;
grant insert, update, delete on public.agenda_services, public.agenda_barbers to authenticated;
grant select on public.agenda_services, public.agenda_barbers to anon, authenticated;

-- Bucket público apenas para imagens do site; escrita/exclusão somente por administrador.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'barberestilo-site',
  'barberestilo-site',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']::text[]
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public reads Barberestilo site images" on storage.objects;
create policy "Public reads Barberestilo site images"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'barberestilo-site');
drop policy if exists "Admins upload Barberestilo site images" on storage.objects;
create policy "Admins upload Barberestilo site images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'barberestilo-site'
    and (select public.agenda_is_admin())
    and (storage.extension(name) = any (array['jpg', 'jpeg', 'png', 'webp']))
);
drop policy if exists "Admins update Barberestilo site images" on storage.objects;
create policy "Admins update Barberestilo site images"
  on storage.objects for update to authenticated
  using (bucket_id = 'barberestilo-site' and (select public.agenda_is_admin()))
  with check (
    bucket_id = 'barberestilo-site'
    and (select public.agenda_is_admin())
    and (storage.extension(name) = any (array['jpg', 'jpeg', 'png', 'webp']))
);
drop policy if exists "Admins delete Barberestilo site images" on storage.objects;
create policy "Admins delete Barberestilo site images"
  on storage.objects for delete to authenticated
  using (bucket_id = 'barberestilo-site' and (select public.agenda_is_admin()));

-- Atualiza a resposta pública usada pelo site, sem expor campos administrativos.
create or replace function public.agenda_public_settings()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select pg_catalog.jsonb_build_object(
    'businessName', s.business_name,
    'timeZone', s.time_zone,
    'bookingHorizonDays', s.booking_horizon_days,
    'minimumAdvanceMinutes', s.minimum_advance_minutes,
    'bookingIntervalMinutes', s.booking_interval_minutes,
    'bufferMinutes', s.buffer_minutes,
    'phone', s.phone,
    'address', s.address,
    'city', s.city,
    'instagram', s.instagram,
    'cancellationPolicy', s.cancellation_policy,
    'logoUrl', s.logo_url,
    'brandTagline', s.brand_tagline,
    'openingHours', coalesce((
      select pg_catalog.jsonb_object_agg(
        h.iso_weekday::text,
        case when h.is_closed then pg_catalog.jsonb_build_object('closed', true)
          else pg_catalog.jsonb_build_object(
            'open', pg_catalog.to_char(pg_catalog.make_interval(mins => h.open_minute), 'HH24:MI'),
            'close', pg_catalog.to_char(pg_catalog.make_interval(mins => h.close_minute), 'HH24:MI')
          )
        end
      )
      from public.agenda_business_hours h
    ), '{}'::jsonb)
  )
  from public.agenda_settings s
  where s.id = true;
$$;
revoke all on function public.agenda_public_settings() from public;
grant execute on function public.agenda_public_settings() to anon, authenticated;

-- Conteúdo inicial = textos genéricos já existentes no site, editáveis no painel.
-- Sem informações operacionais, preços, biografias, depoimentos ou dados comerciais inventados.
insert into public.site_sections (
  section_key, page_key, label, eyebrow, title, highlight, subtitle, body,
  secondary_title, secondary_body, image_url, image_alt, cta_label, cta_url,
  secondary_cta_label, secondary_cta_url, meta_title, meta_description, sort_order
) values
  ('layout.header', 'layout', 'Cabeçalho e marca', 'BARBEARIA · ESTILO COM INTENÇÃO', 'BARBERESTILO', '', 'Seu próximo corte começa com uma boa escolha.', '', '', '', '', '', 'Agendar horário', '/agendar', '', '', '', '', 1),
  ('layout.footer', 'layout', 'Rodapé', '', '', '', '', 'Um espaço para cuidar do seu visual com atenção aos detalhes.', '', '', '', '', '', '', '', '', '', '', 2),
  ('home.hero', 'home', 'Início — destaque principal', 'CORTE, CUIDADO E PRESENÇA', 'Seu estilo.', 'Sua assinatura.', 'Um bom corte não muda quem você é. Ele revela o que já estava aí.', '', '', '', '/images/barber-hero.jpg', 'Fotografia ilustrativa de atendimento em barbearia.', 'Agendar meu horário', '/agendar', 'Conhecer os serviços', '/servicos', 'Estilo que começa com você', 'Conheça os serviços e escolha um horário para seu próximo atendimento.', 10),
  ('home.intro', 'home', 'Início — apresentação', 'BARBERESTILO · UM BOM COMEÇO', 'Detalhe por detalhe.', 'Do seu jeito.', '', 'Escolha um serviço, encontre um horário disponível e venha cuidar do visual. A agenda online mostra os serviços e profissionais ativos no catálogo.', 'Um corte pensado para você.', 'Seu estilo começa na conversa e aparece nos detalhes.', '', '', 'Conheça a proposta', '/sobre', '', '', '', '', 20),
  ('home.services', 'home', 'Início — serviços em destaque', 'O QUE VOCÊ PROCURA?', 'Encontre seu', 'próximo visual.', '', '', '', '', '', '', 'Ver todos os serviços', '/servicos', '', '', '', '', 30),
  ('home.experience', 'home', 'Início — agendamento', 'O SEU TEMPO IMPORTA', 'Um horário reservado.', 'Um momento seu.', 'Consulte os horários abertos para cada profissional e serviço. A confirmação acontece depois que a reserva for gravada no sistema.', '', '', '', '/images/barbershop-interior.jpg', 'Interior de barbearia em fotografia ilustrativa.', 'Encontrar um horário', '/agendar', '', '', '', '', 40),
  ('home.team', 'home', 'Início — profissionais', 'QUEM CUIDA DO SEU VISUAL', 'Encontre o profissional', 'que combina com você.', '', '', '', '', '', '', 'Conhecer profissionais', '/profissionais', '', '', '', '', 50),
  ('home.cta', 'home', 'Início — chamada final', 'SEU PRÓXIMO CAPÍTULO', 'Pronto para renovar', 'o visual?', '', '', '', '', '', '', 'Agendar agora', '/agendar', '', '', '', '', 60),
  ('services.hero', 'services', 'Serviços — cabeçalho', 'NOSSO CATÁLOGO', 'O cuidado certo', 'para o seu estilo.', 'Serviços, valores e tempos exibidos são lidos do catálogo conectado à agenda.', '', '', '', '/images/barber-cut.jpg', 'Fotografia ilustrativa de barbearia.', 'Escolher horário', '/agendar', '', '', 'Serviços', 'Veja serviços ativos, durações e preços cadastrados no catálogo.', 10),
  ('services.list', 'services', 'Serviços — catálogo', 'SERVIÇOS DISPONÍVEIS', 'Escolha o seu.', '', '', '', '', '', '', '', '', '', '', '', '', '', 20),
  ('professionals.hero', 'professionals', 'Profissionais — cabeçalho', 'QUEM VAI CUIDAR DO SEU VISUAL', 'Seu estilo merece', 'boas mãos.', 'Escolha um profissional disponível no momento de reservar seu horário.', '', '', '', '/images/barber-hero.jpg', 'Fotografia ilustrativa de barbearia.', 'Agendar com a equipe', '/agendar', '', '', 'Profissionais', 'Conheça os profissionais ativos no catálogo da Barberestilo.', 10),
  ('professionals.list', 'professionals', 'Profissionais — equipe', 'EQUIPE BARBERESTILO', 'Profissionais.', '', '', '', '', '', '', '', '', '', '', '', '', '', 20),
  ('about.hero', 'about', 'Sobre — cabeçalho', 'A BARBERESTILO', 'Estilo não se explica.', 'Se expressa.', 'Um lugar para cuidar do visual com atenção, respeito ao seu tempo e espaço para ser você.', '', '', '', '/images/barbershop-interior.jpg', 'Fotografia ilustrativa de ambiente de barbearia.', 'Venha conhecer', '/agendar', '', '', 'A Barberestilo', 'Conheça a proposta da Barberestilo.', 10),
  ('about.story', 'about', 'Sobre — história e valores', 'NOSSA IDEIA', 'Um visual que', 'faz sentido para você.', 'A Barberestilo foi pensada para unir cuidado pessoal e identidade. A história oficial, os valores e os detalhes do espaço devem ser preenchidos pelo responsável antes da publicação.', '', 'Personalidade', 'Atenção', '/images/barber-cut.jpg', 'Fotografia ilustrativa de um corte de cabelo.', '', '', '', '', '', '', 20),
  ('about.note', 'about', 'Sobre — informações a confirmar', 'ANTES DE PUBLICAR', 'Uma marca pronta para receber', 'a sua história.', 'Endereço, origem da barbearia, horários, fotos oficiais e políticas precisam ser confirmados pelo responsável. Até lá, esta página não atribui datas, credenciais ou depoimentos fictícios.', '', '', '', '', '', 'Ver contato configurado', '/contato', '', '', '', '', 30),
  ('contact.hero', 'contact', 'Contato — cabeçalho', 'FALE COM A GENTE', 'Vamos conversar', 'sobre seu estilo?', 'Use os canais que estiverem configurados pelo estabelecimento.', '', '', '', '', '', '', '', '', '', 'Contato', 'Consulte os canais de contato configurados para a Barberestilo.', 10),
  ('contact.intro', 'contact', 'Contato — apresentação', 'CONTATO', 'Estamos por aqui.', '', 'O formulário de mensagens será habilitado quando houver uma integração segura configurada para receber e proteger os envios.', '', '', '', '', '', '', '', '', '', '', '', 20),
  ('contact.hours', 'contact', 'Contato — horários', '', '', '', 'Horários de funcionamento e localização só serão exibidos depois que forem configurados com os dados oficiais.', '', '', '', '', '', '', '', '', '', '', '', 30),
  ('booking.hero', 'booking', 'Agendamento — cabeçalho', 'AGENDA BARBERESTILO', 'Seu próximo', 'bom momento.', 'Selecione os detalhes e confirme sua reserva online.', '', '', '', '', '', '', '', '', '', 'Agendar horário', 'Escolha serviço, profissional, data e horário para enviar uma reserva à Barberestilo.', 10),
  ('privacy.hero', 'legal', 'Privacidade — cabeçalho', 'TRANSPARÊNCIA', 'Política de', 'privacidade.', 'Documento-base; precisa ser revisado pelo responsável antes da publicação.', '', '', '', '', '', '', '', '', '', 'Privacidade', 'Informações sobre dados usados no agendamento.', 10),
  ('privacy.data', 'legal', 'Privacidade — dados usados', '', 'Dados usados no agendamento', '', '', 'O fluxo atual solicita nome, telefone e uma observação opcional para criar e organizar a reserva. O e-mail não é solicitado no agendamento como visitante.', '', '', '', '', '', '', '', '', '', '', 20),
  ('privacy.access', 'legal', 'Privacidade — finalidade e acesso', '', 'Finalidade e acesso', '', '', 'As informações são usadas para identificar e administrar o atendimento. Contas administrativas precisam ser autorizadas explicitamente por um operador confiável.', '', '', '', '', '', '', '', '', '', '', 30),
  ('privacy.pending', 'legal', 'Privacidade — pontos pendentes', '', 'O que falta completar', '', '', 'O responsável deve informar a identidade do controlador, canal para solicitações dos titulares, prazos de retenção e procedimento de exclusão. Este texto não substitui revisão jurídica.', '', '', '', '', '', '', '', '', '', '', 40),
  ('terms.hero', 'legal', 'Termos — cabeçalho', 'INFORMAÇÕES DE USO', 'Termos de', 'uso.', 'Documento-base; precisa ser revisado pelo responsável antes da publicação.', '', '', '', '', '', '', '', '', '', 'Termos de uso', 'Informações sobre o uso da agenda online.', 50),
  ('terms.booking', 'legal', 'Termos — uso da agenda', '', 'Uso da agenda online', '', '', 'Uma reserva só é confirmada após a resposta de persistência da operação no banco. A disponibilidade é consultada novamente no momento de salvar.', '', '', '', '', '', '', '', '', '', '', 60),
  ('terms.rules', 'legal', 'Termos — regras comerciais', '', 'Regras comerciais', '', '', 'Políticas de cancelamento, reagendamento, atrasos, pagamentos, preços e horários devem ser fornecidas e aprovadas pelo estabelecimento. Não há pagamentos online habilitados neste sistema.', '', '', '', '', '', '', '', '', '', '', 70),
  ('terms.business', 'legal', 'Termos — negócio', '', 'Informações do negócio', '', '', 'Endereço, cidade, telefone, canais de contato, funcionamento e demais dados operacionais precisam ser configurados pelo responsável antes de disponibilizar o serviço ao público.', '', '', '', '', '', '', '', '', '', '', 80)
on conflict (section_key) do nothing;

-- Corrige a correspondência dos campos da seção Sobre; só toca no seed original ainda não editado.
update public.site_sections
set secondary_body = 'Seu estilo, suas escolhas.',
    tertiary_title = 'Atenção',
    tertiary_body = 'Detalhes importam.'
where section_key = 'about.story'
  and secondary_body = 'Atenção'
  and tertiary_title = ''
  and tertiary_body = '';

-- Recria o retorno público sem ampliar as permissões de leitura das tabelas administrativas.
create or replace function public.agenda_public_settings()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select pg_catalog.jsonb_build_object(
    'businessName', s.business_name,
    'timeZone', s.time_zone,
    'bookingHorizonDays', s.booking_horizon_days,
    'minimumAdvanceMinutes', s.minimum_advance_minutes,
    'bookingIntervalMinutes', s.booking_interval_minutes,
    'bufferMinutes', s.buffer_minutes,
    'phone', s.phone,
    'address', s.address,
    'city', s.city,
    'instagram', s.instagram,
    'cancellationPolicy', s.cancellation_policy,
    'logoUrl', s.logo_url,
    'brandTagline', s.brand_tagline,
    'openingHours', coalesce((
      select pg_catalog.jsonb_object_agg(
        h.iso_weekday::text,
        case when h.is_closed then pg_catalog.jsonb_build_object('closed', true)
          else pg_catalog.jsonb_build_object(
            'open', pg_catalog.to_char(pg_catalog.make_interval(mins => h.open_minute), 'HH24:MI'),
            'close', pg_catalog.to_char(pg_catalog.make_interval(mins => h.close_minute), 'HH24:MI')
          )
        end
      )
      from public.agenda_business_hours h
    ), '{}'::jsonb)
  )
  from public.agenda_settings s
  where s.id = true;
$$;
revoke all on function public.agenda_public_settings() from public;
grant execute on function public.agenda_public_settings() to anon, authenticated;
