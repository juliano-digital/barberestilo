-- Migration do backend dedicado Barberestilo.
-- Preparada localmente; não foi aplicada a nenhum projeto remoto.
-- Não insere endereço, telefone, expediente, serviços ou profissionais fictícios.

create table public.agenda_settings (
  id boolean primary key default true check (id),
  business_name text not null default 'Barberestilo'
    check (length(trim(business_name)) between 2 and 80),
  time_zone text not null default 'America/Sao_Paulo',
  booking_interval_minutes smallint not null default 30
    check (booking_interval_minutes between 5 and 120),
  booking_horizon_days smallint not null default 60
    check (booking_horizon_days between 1 and 365),
  minimum_advance_minutes integer not null default 0
    check (minimum_advance_minutes between 0 and 525600),
  buffer_minutes smallint not null default 0
    check (buffer_minutes between 0 and 240),
  phone text check (phone is null or length(trim(phone)) between 10 and 24),
  address text check (address is null or length(trim(address)) <= 240),
  city text check (city is null or length(trim(city)) <= 100),
  instagram text check (instagram is null or length(trim(instagram)) <= 40),
  cancellation_policy text check (cancellation_policy is null or length(trim(cancellation_policy)) <= 1000),
  cancellation_deadline_minutes integer
    check (cancellation_deadline_minutes is null or cancellation_deadline_minutes between 0 and 525600),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

insert into public.agenda_settings (id, business_name, time_zone)
values (true, 'Barberestilo', 'America/Sao_Paulo');

create table public.agenda_business_hours (
  iso_weekday smallint primary key check (iso_weekday between 1 and 7),
  is_closed boolean not null default false,
  open_minute integer,
  close_minute integer,
  check (
    (is_closed and open_minute is null and close_minute is null)
    or (
      not is_closed
      and open_minute is not null
      and close_minute is not null
      and open_minute between 0 and 1439
      and close_minute between 1 and 1440
      and close_minute > open_minute
    )
  )
);

create table public.agenda_barber_hours (
  barber_id text not null references public.agenda_barbers (id) on delete cascade,
  iso_weekday smallint not null check (iso_weekday between 1 and 7),
  is_closed boolean not null default false,
  open_minute integer,
  close_minute integer,
  primary key (barber_id, iso_weekday),
  check (
    (is_closed and open_minute is null and close_minute is null)
    or (
      not is_closed
      and open_minute is not null
      and close_minute is not null
      and open_minute between 0 and 1439
      and close_minute between 1 and 1440
      and close_minute > open_minute
    )
  )
);

create table public.agenda_blocked_times (
  id uuid primary key default gen_random_uuid(),
  barber_id text references public.agenda_barbers (id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text not null default '' check (length(trim(reason)) <= 160),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create index agenda_blocked_times_by_period
  on public.agenda_blocked_times using gist (tstzrange(starts_at, ends_at, '[)'));
create index agenda_blocked_times_by_barber
  on public.agenda_blocked_times (barber_id, starts_at, ends_at);

-- Desativa somente os itens de demonstração ainda idênticos aos valores inseridos pela
-- migration inicial. Registros e vínculos históricos são preservados.
update public.agenda_services
set active = false
where (id = 'corte' and name = 'Corte' and description = 'Corte na tesoura ou máquina')
   or (id = 'barba' and name = 'Barba' and description = 'Desenho, toalha quente e acabamento')
   or (id = 'combo' and name = 'Corte + barba' and description = 'O cuidado completo, sem pressa');

update public.agenda_barbers
set active = false
where (id = 'andre' and name = 'André' and title = 'Barbeiro sênior' and initials = 'A')
   or (id = 'rafael' and name = 'Rafael' and title = 'Especialista em degradê' and initials = 'R')
   or (id = 'caio' and name = 'Caio' and title = 'Corte clássico e barba' and initials = 'C');

alter table public.agenda_settings enable row level security;
alter table public.agenda_business_hours enable row level security;
alter table public.agenda_barber_hours enable row level security;
alter table public.agenda_blocked_times enable row level security;

create policy "Agenda admins manage business settings"
  on public.agenda_settings for all to authenticated
  using ((select public.agenda_is_admin()))
  with check ((select public.agenda_is_admin()));
create policy "Agenda admins manage business hours"
  on public.agenda_business_hours for all to authenticated
  using ((select public.agenda_is_admin()))
  with check ((select public.agenda_is_admin()));
create policy "Agenda admins manage barber hours"
  on public.agenda_barber_hours for all to authenticated
  using ((select public.agenda_is_admin()))
  with check ((select public.agenda_is_admin()));
create policy "Agenda admins manage blocked times"
  on public.agenda_blocked_times for all to authenticated
  using ((select public.agenda_is_admin()))
  with check ((select public.agenda_is_admin()));

revoke all on public.agenda_settings, public.agenda_business_hours,
  public.agenda_barber_hours, public.agenda_blocked_times from public, anon, authenticated;
grant select, insert, update, delete on public.agenda_settings,
  public.agenda_business_hours, public.agenda_barber_hours,
  public.agenda_blocked_times to authenticated;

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

-- Slots são calculados usando expediente configurado, duração + intervalo, escala individual,
-- antecedência, horizonte, folgas e bloqueios. Se não houver expediente cadastrado, não abre slots.
create or replace function public.agenda_available_slots(
  p_date date,
  p_service_id text,
  p_barber_id text
)
returns table (slot text, start_minute integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_service public.agenda_services%rowtype;
  v_settings public.agenda_settings%rowtype;
  v_hours public.agenda_business_hours%rowtype;
  v_barber_hours public.agenda_barber_hours%rowtype;
  v_today date;
  v_open integer;
  v_close integer;
  v_duration integer;
  v_step integer;
begin
  select s.* into v_service
  from public.agenda_services s
  where s.id = p_service_id and s.active;
  if not found then
    raise exception 'Serviço indisponível.';
  end if;

  if not exists (
    select 1 from public.agenda_barbers b
    where b.id = p_barber_id and b.active
  ) then
    raise exception 'Profissional indisponível.';
  end if;

  select s.* into v_settings from public.agenda_settings s where s.id = true;
  if not found then
    raise exception 'Configure os dados de funcionamento da barbearia.';
  end if;

  v_today := (pg_catalog.now() at time zone v_settings.time_zone)::date;
  if p_date is null or p_date < v_today
    or p_date > v_today + v_settings.booking_horizon_days then
    return;
  end if;

  select h.* into v_hours
  from public.agenda_business_hours h
  where h.iso_weekday = extract(isodow from p_date)::smallint;
  if not found or v_hours.is_closed then
    return;
  end if;

  v_open := v_hours.open_minute;
  v_close := v_hours.close_minute;

  select h.* into v_barber_hours
  from public.agenda_barber_hours h
  where h.barber_id = p_barber_id
    and h.iso_weekday = extract(isodow from p_date)::smallint;
  if found then
    if v_barber_hours.is_closed then
      return;
    end if;
    v_open := greatest(v_open, v_barber_hours.open_minute);
    v_close := least(v_close, v_barber_hours.close_minute);
  end if;

  if v_close <= v_open then
    return;
  end if;

  v_duration := v_service.duration_minutes + v_settings.buffer_minutes;
  v_step := v_settings.booking_interval_minutes;

  return query
  select
    pg_catalog.to_char(p_date::timestamp + pg_catalog.make_interval(mins => candidate.start_minute), 'HH24:MI'),
    candidate.start_minute
  from pg_catalog.generate_series(v_open, v_close - v_duration, v_step) as candidate(start_minute)
  where (p_date::timestamp + pg_catalog.make_interval(mins => candidate.start_minute))
      > (pg_catalog.now() at time zone v_settings.time_zone)
        + pg_catalog.make_interval(mins => v_settings.minimum_advance_minutes)
    and not exists (
      select 1 from public.agenda_bookings b
      where b.booking_date = p_date
        and b.barber_id = p_barber_id
        and b.status = 'confirmed'
        and candidate.start_minute < b.end_minute
        and candidate.start_minute + v_duration > b.start_minute
    )
    and not exists (
      select 1 from public.agenda_blocked_times blocked
      where (blocked.barber_id is null or blocked.barber_id = p_barber_id)
        and blocked.starts_at < (
          (p_date::timestamp + pg_catalog.make_interval(mins => candidate.start_minute + v_duration))
          at time zone v_settings.time_zone
        )
        and blocked.ends_at > (
          (p_date::timestamp + pg_catalog.make_interval(mins => candidate.start_minute))
          at time zone v_settings.time_zone
        )
    )
  order by candidate.start_minute;
end;
$$;

-- A constraint anterior limitava todos os expedientes a 19h. A nova validação usa o expediente
-- configurado na tabela; minutos continuam limitados ao intervalo do mesmo dia.
alter table public.agenda_bookings drop constraint if exists agenda_bookings_check;
alter table public.agenda_bookings
  add constraint agenda_bookings_minute_range
  check (start_minute >= 0 and end_minute <= 1440 and end_minute > start_minute);

create or replace function public.agenda_create_booking(
  p_customer_name text,
  p_customer_phone text,
  p_service_id text,
  p_barber_id text,
  p_booking_date date,
  p_start_time text,
  p_notes text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_service public.agenda_services%rowtype;
  v_barber public.agenda_barbers%rowtype;
  v_settings public.agenda_settings%rowtype;
  v_hours public.agenda_business_hours%rowtype;
  v_barber_hours public.agenda_barber_hours%rowtype;
  v_today date;
  v_open integer;
  v_close integer;
  v_start_minute integer;
  v_service_end_minute integer;
  v_end_minute integer;
  v_start_local timestamp without time zone;
  v_service_end_local timestamp without time zone;
  v_end_local timestamp without time zone;
  v_start_at timestamptz;
  v_end_at timestamptz;
  v_booking_id uuid;
begin
  if p_customer_name is null or length(trim(p_customer_name)) not between 2 and 80 then
    raise exception 'Informe um nome entre 2 e 80 caracteres.';
  end if;
  if p_customer_phone is null or length(trim(p_customer_phone)) not between 10 and 24
    or p_customer_phone !~ '^[0-9+() .-]+$'
    or length(regexp_replace(p_customer_phone, '\D', '', 'g')) not between 10 and 13 then
    raise exception 'Informe um telefone válido com DDD.';
  end if;
  if p_notes is not null and length(trim(p_notes)) > 300 then
    raise exception 'A observação deve ter no máximo 300 caracteres.';
  end if;
  if p_start_time is null or p_start_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
    raise exception 'Escolha um horário válido.';
  end if;

  select s.* into v_service
  from public.agenda_services s
  where s.id = p_service_id and s.active;
  if not found then
    raise exception 'Serviço indisponível. Atualize a página e tente novamente.';
  end if;

  select b.* into v_barber
  from public.agenda_barbers b
  where b.id = p_barber_id and b.active;
  if not found then
    raise exception 'Profissional indisponível. Atualize a página e tente novamente.';
  end if;

  select s.* into v_settings from public.agenda_settings s where s.id = true;
  if not found then
    raise exception 'Configure os dados de funcionamento da barbearia.';
  end if;

  v_today := (pg_catalog.now() at time zone v_settings.time_zone)::date;
  if p_booking_date is null or p_booking_date < v_today
    or p_booking_date > v_today + v_settings.booking_horizon_days then
    raise exception 'Escolha uma data dentro do horizonte de reservas configurado.';
  end if;

  select h.* into v_hours
  from public.agenda_business_hours h
  where h.iso_weekday = extract(isodow from p_booking_date)::smallint;
  if not found or v_hours.is_closed then
    raise exception 'A barbearia não atende nessa data.';
  end if;

  v_open := v_hours.open_minute;
  v_close := v_hours.close_minute;

  select h.* into v_barber_hours
  from public.agenda_barber_hours h
  where h.barber_id = p_barber_id
    and h.iso_weekday = extract(isodow from p_booking_date)::smallint;
  if found then
    if v_barber_hours.is_closed then
      raise exception 'Esse profissional não atende nessa data.';
    end if;
    v_open := greatest(v_open, v_barber_hours.open_minute);
    v_close := least(v_close, v_barber_hours.close_minute);
  end if;

  v_start_minute := extract(hour from p_start_time::time)::integer * 60
    + extract(minute from p_start_time::time)::integer;
  v_service_end_minute := v_start_minute + v_service.duration_minutes;
  v_end_minute := v_service_end_minute + v_settings.buffer_minutes;
  if v_close <= v_open
    or v_start_minute < v_open
    or v_start_minute % v_settings.booking_interval_minutes <> v_open % v_settings.booking_interval_minutes
    or v_end_minute > v_close then
    raise exception 'Esse horário não faz parte da agenda. Escolha um dos horários disponíveis.';
  end if;

  v_start_local := p_booking_date::timestamp + pg_catalog.make_interval(mins => v_start_minute);
  v_service_end_local := p_booking_date::timestamp + pg_catalog.make_interval(mins => v_service_end_minute);
  v_end_local := p_booking_date::timestamp + pg_catalog.make_interval(mins => v_end_minute);
  if v_start_local <= (pg_catalog.now() at time zone v_settings.time_zone)
      + pg_catalog.make_interval(mins => v_settings.minimum_advance_minutes) then
    raise exception 'Esse horário está dentro do limite de antecedência. Escolha outro.';
  end if;

  v_start_at := v_start_local at time zone v_settings.time_zone;
  v_end_at := v_end_local at time zone v_settings.time_zone;
  if exists (
    select 1 from public.agenda_blocked_times blocked
    where (blocked.barber_id is null or blocked.barber_id = p_barber_id)
      and blocked.starts_at < v_end_at
      and blocked.ends_at > v_start_at
  ) then
    raise exception 'Esse horário está bloqueado. Escolha outro horário.';
  end if;

  insert into public.agenda_bookings (
    customer_name, customer_phone, service_id, barber_id,
    service_name, barber_name, price_cents, booking_date,
    start_minute, end_minute, starts_at, ends_at, status, notes
  ) values (
    trim(p_customer_name), trim(p_customer_phone), v_service.id, v_barber.id,
    v_service.name, v_barber.name, v_service.price_cents, p_booking_date,
    v_start_minute, v_end_minute, v_start_at, v_end_at,
    'confirmed', coalesce(trim(p_notes), '')
  ) returning id into v_booking_id;

  return pg_catalog.jsonb_build_object(
    'id', v_booking_id,
    'customerName', trim(p_customer_name),
    'service', v_service.name,
    'barber', v_barber.name,
    'date', p_booking_date,
    'time', pg_catalog.to_char(v_start_local, 'HH24:MI'),
    'endTime', pg_catalog.to_char(v_service_end_local, 'HH24:MI'),
    'priceCents', v_service.price_cents
  );
exception
  when exclusion_violation then
    raise exception 'Esse horário acabou de ser reservado. Escolha outro horário.';
end;
$$;

revoke all on function public.agenda_public_settings() from public;
revoke all on function public.agenda_available_slots(date, text, text) from public;
revoke all on function public.agenda_create_booking(text, text, text, text, date, text, text) from public;
grant execute on function public.agenda_public_settings() to anon, authenticated;
grant execute on function public.agenda_available_slots(date, text, text) to anon, authenticated;
grant execute on function public.agenda_create_booking(text, text, text, text, date, text, text) to anon, authenticated;
