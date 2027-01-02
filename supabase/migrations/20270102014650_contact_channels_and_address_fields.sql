-- Campos completos e independentes para a página pública de contato.
-- Os valores atuais de telefone e endereço são preservados e copiados para os campos mais específicos.
alter table public.agenda_settings
  add column if not exists whatsapp_phone text,
  add column if not exists street text,
  add column if not exists neighborhood text,
  add column if not exists facebook_url text,
  add column if not exists google_maps_url text;

alter table public.agenda_settings
  drop constraint if exists agenda_settings_instagram_check;

do $$
begin
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conrelid = 'public.agenda_settings'::regclass
      and conname = 'agenda_settings_instagram_link_check'
  ) then
    alter table public.agenda_settings
      add constraint agenda_settings_instagram_link_check
      check (instagram is null or length(trim(instagram)) <= 500);
  end if;
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conrelid = 'public.agenda_settings'::regclass
      and conname = 'agenda_settings_whatsapp_phone_check'
  ) then
    alter table public.agenda_settings
      add constraint agenda_settings_whatsapp_phone_check
      check (whatsapp_phone is null or length(trim(whatsapp_phone)) between 10 and 24);
  end if;
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conrelid = 'public.agenda_settings'::regclass
      and conname = 'agenda_settings_street_check'
  ) then
    alter table public.agenda_settings
      add constraint agenda_settings_street_check
      check (street is null or length(trim(street)) <= 240);
  end if;
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conrelid = 'public.agenda_settings'::regclass
      and conname = 'agenda_settings_neighborhood_check'
  ) then
    alter table public.agenda_settings
      add constraint agenda_settings_neighborhood_check
      check (neighborhood is null or length(trim(neighborhood)) <= 120);
  end if;
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conrelid = 'public.agenda_settings'::regclass
      and conname = 'agenda_settings_facebook_url_check'
  ) then
    alter table public.agenda_settings
      add constraint agenda_settings_facebook_url_check
      check (facebook_url is null or length(trim(facebook_url)) <= 500);
  end if;
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conrelid = 'public.agenda_settings'::regclass
      and conname = 'agenda_settings_google_maps_url_check'
  ) then
    alter table public.agenda_settings
      add constraint agenda_settings_google_maps_url_check
      check (google_maps_url is null or length(trim(google_maps_url)) <= 500);
  end if;
end;
$$;

update public.agenda_settings
set street = coalesce(nullif(trim(street), ''), nullif(trim(address), '')),
    whatsapp_phone = coalesce(nullif(trim(whatsapp_phone), ''), nullif(trim(phone), ''))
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
    'street', s.street,
    'address', coalesce(s.street, s.address),
    'neighborhood', s.neighborhood,
    'city', s.city,
    'instagram', s.instagram,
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
