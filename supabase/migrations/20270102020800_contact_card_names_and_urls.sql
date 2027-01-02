-- Campos separados para o texto exibido e o destino de cada cartão de contato.
alter table public.agenda_settings
  add column if not exists whatsapp_name text,
  add column if not exists whatsapp_url text,
  add column if not exists instagram_name text,
  add column if not exists instagram_url text,
  add column if not exists facebook_name text;

do $$
begin
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conrelid = 'public.agenda_settings'::regclass
      and conname = 'agenda_settings_whatsapp_name_check'
  ) then
    alter table public.agenda_settings
      add constraint agenda_settings_whatsapp_name_check
      check (whatsapp_name is null or length(trim(whatsapp_name)) <= 120);
  end if;
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conrelid = 'public.agenda_settings'::regclass
      and conname = 'agenda_settings_whatsapp_url_check'
  ) then
    alter table public.agenda_settings
      add constraint agenda_settings_whatsapp_url_check
      check (whatsapp_url is null or length(trim(whatsapp_url)) <= 500);
  end if;
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conrelid = 'public.agenda_settings'::regclass
      and conname = 'agenda_settings_instagram_name_check'
  ) then
    alter table public.agenda_settings
      add constraint agenda_settings_instagram_name_check
      check (instagram_name is null or length(trim(instagram_name)) <= 120);
  end if;
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conrelid = 'public.agenda_settings'::regclass
      and conname = 'agenda_settings_instagram_url_check'
  ) then
    alter table public.agenda_settings
      add constraint agenda_settings_instagram_url_check
      check (instagram_url is null or length(trim(instagram_url)) <= 500);
  end if;
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conrelid = 'public.agenda_settings'::regclass
      and conname = 'agenda_settings_facebook_name_check'
  ) then
    alter table public.agenda_settings
      add constraint agenda_settings_facebook_name_check
      check (facebook_name is null or length(trim(facebook_name)) <= 120);
  end if;
end;
$$;

-- O responsável pediu que os cartões públicos antigos fiquem vazios até serem preenchidos no Admin.
-- Expediente, regras de reserva, catálogo e demais configurações permanecem intactos.
update public.agenda_settings
set phone = null,
    whatsapp_phone = null,
    address = null,
    street = null,
    neighborhood = null,
    city = null,
    instagram = null,
    facebook_url = null,
    google_maps_url = null,
    whatsapp_name = null,
    whatsapp_url = null,
    instagram_name = null,
    instagram_url = null,
    facebook_name = null
where id = true;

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
    'whatsappPhone', s.whatsapp_phone,
    'whatsappName', s.whatsapp_name,
    'whatsappUrl', s.whatsapp_url,
    'street', s.street,
    'address', coalesce(s.street, s.address),
    'neighborhood', s.neighborhood,
    'city', s.city,
    'instagram', s.instagram,
    'instagramName', s.instagram_name,
    'instagramUrl', s.instagram_url,
    'facebookName', s.facebook_name,
    'facebookUrl', s.facebook_url,
    'googleMapsUrl', s.google_maps_url,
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
