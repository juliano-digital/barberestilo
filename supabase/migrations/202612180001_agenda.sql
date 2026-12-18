create extension if not exists btree_gist;

create table public.agenda_services (
  id text primary key,
  name text not null,
  description text not null,
  duration_minutes integer not null check (duration_minutes > 0),
  price_cents integer not null check (price_cents >= 0),
  active boolean not null default true
);

create table public.agenda_barbers (
  id text primary key,
  name text not null,
  title text not null,
  initials text not null,
  active boolean not null default true
);

insert into public.agenda_services (id, name, description, duration_minutes, price_cents) values
  ('corte', 'Corte', 'Corte na tesoura ou máquina', 45, 6500),
  ('barba', 'Barba', 'Desenho, toalha quente e acabamento', 30, 4500),
  ('combo', 'Corte + barba', 'O cuidado completo, sem pressa', 75, 9900)
on conflict (id) do update set
  name = excluded.name,
  description = excluded.description,
  duration_minutes = excluded.duration_minutes,
  price_cents = excluded.price_cents;

insert into public.agenda_barbers (id, name, title, initials) values
  ('andre', 'André', 'Barbeiro sênior', 'A'),
  ('rafael', 'Rafael', 'Especialista em degradê', 'R'),
  ('caio', 'Caio', 'Corte clássico e barba', 'C')
on conflict (id) do update set
  name = excluded.name,
  title = excluded.title,
  initials = excluded.initials;

create table public.agenda_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.agenda_bookings (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null check (length(trim(customer_name)) between 2 and 80),
  customer_phone text not null check (length(trim(customer_phone)) between 10 and 24),
  service_id text not null references public.agenda_services (id),
  barber_id text not null references public.agenda_barbers (id),
  service_name text not null,
  barber_name text not null,
  price_cents integer not null check (price_cents >= 0),
  booking_date date not null,
  start_minute integer not null,
  end_minute integer not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'confirmed' check (status in ('confirmed', 'cancelled')),
  notes text not null default '' check (length(trim(notes)) <= 300),
  created_at timestamptz not null default now(),
  check (start_minute >= 540 and end_minute <= 1140 and end_minute > start_minute),
  constraint agenda_bookings_no_overlap
    exclude using gist (
      barber_id with =,
      tstzrange(starts_at, ends_at, '[)') with &&
    ) where (status = 'confirmed')
);

create index agenda_bookings_by_date_barber
  on public.agenda_bookings (booking_date, barber_id, status, start_minute);

alter table public.agenda_services enable row level security;
alter table public.agenda_barbers enable row level security;
alter table public.agenda_admins enable row level security;
alter table public.agenda_bookings enable row level security;

create policy "Anyone can read active agenda services"
  on public.agenda_services for select to anon, authenticated using (active);
create policy "Anyone can read active agenda barbers"
  on public.agenda_barbers for select to anon, authenticated using (active);
create policy "Admins can read their own agenda role"
  on public.agenda_admins for select to authenticated using (user_id = (select auth.uid()));

revoke all on public.agenda_services, public.agenda_barbers from public;
revoke all on public.agenda_admins, public.agenda_bookings from public, anon, authenticated;
grant select on public.agenda_services, public.agenda_barbers to anon, authenticated;
grant select on public.agenda_admins, public.agenda_bookings to authenticated;

create or replace function public.agenda_is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.agenda_admins a
    where a.user_id = (select auth.uid())
  );
$$;

create policy "Admins can read agenda bookings"
  on public.agenda_bookings for select to authenticated using ((select public.agenda_is_admin()));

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
  v_duration integer;
  v_today date;
begin
  select s.duration_minutes into v_duration
  from public.agenda_services s
  where s.id = p_service_id and s.active;
  if v_duration is null then
    raise exception 'Serviço indisponível.';
  end if;

  if not exists (
    select 1 from public.agenda_barbers b
    where b.id = p_barber_id and b.active
  ) then
    raise exception 'Profissional indisponível.';
  end if;

  v_today := (pg_catalog.now() at time zone 'America/Sao_Paulo')::date;
  if p_date is null or p_date < v_today or p_date > v_today + 60
    or extract(isodow from p_date) = 7 then
    return;
  end if;

  return query
  select
    pg_catalog.to_char(p_date::timestamp + pg_catalog.make_interval(mins => candidate.start_minute), 'HH24:MI'),
    candidate.start_minute
  from pg_catalog.generate_series(540, 1140 - v_duration, 30) as candidate(start_minute)
  where (p_date::timestamp + pg_catalog.make_interval(mins => candidate.start_minute))
      > (pg_catalog.now() at time zone 'America/Sao_Paulo')
    and not exists (
      select 1 from public.agenda_bookings b
      where b.booking_date = p_date
        and b.barber_id = p_barber_id
        and b.status = 'confirmed'
        and candidate.start_minute < b.end_minute
        and candidate.start_minute + v_duration > b.start_minute
    )
  order by candidate.start_minute;
end;
$$;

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
  v_today date;
  v_start_minute integer;
  v_end_minute integer;
  v_start_local timestamp without time zone;
  v_end_local timestamp without time zone;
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

  v_today := (pg_catalog.now() at time zone 'America/Sao_Paulo')::date;
  if p_booking_date is null or p_booking_date < v_today or p_booking_date > v_today + 60
    or extract(isodow from p_booking_date) = 7 then
    raise exception 'Escolha uma data válida nos próximos 60 dias.';
  end if;

  v_start_minute := extract(hour from p_start_time::time)::integer * 60
    + extract(minute from p_start_time::time)::integer;
  v_end_minute := v_start_minute + v_service.duration_minutes;
  if v_start_minute < 540 or v_start_minute % 30 <> 0 or v_end_minute > 1140 then
    raise exception 'Esse horário não faz parte da agenda. Escolha um dos horários disponíveis.';
  end if;

  v_start_local := p_booking_date::timestamp + pg_catalog.make_interval(mins => v_start_minute);
  v_end_local := p_booking_date::timestamp + pg_catalog.make_interval(mins => v_end_minute);
  if v_start_local <= (pg_catalog.now() at time zone 'America/Sao_Paulo') then
    raise exception 'Esse horário já passou. Escolha outro horário.';
  end if;

  insert into public.agenda_bookings (
    customer_name, customer_phone, service_id, barber_id,
    service_name, barber_name, price_cents, booking_date,
    start_minute, end_minute, starts_at, ends_at, status, notes
  ) values (
    trim(p_customer_name), trim(p_customer_phone), v_service.id, v_barber.id,
    v_service.name, v_barber.name, v_service.price_cents, p_booking_date,
    v_start_minute, v_end_minute,
    v_start_local at time zone 'America/Sao_Paulo',
    v_end_local at time zone 'America/Sao_Paulo',
    'confirmed', coalesce(trim(p_notes), '')
  ) returning id into v_booking_id;

  return pg_catalog.jsonb_build_object(
    'id', v_booking_id,
    'customerName', trim(p_customer_name),
    'service', v_service.name,
    'barber', v_barber.name,
    'date', p_booking_date,
    'time', pg_catalog.to_char(v_start_local, 'HH24:MI'),
    'endTime', pg_catalog.to_char(v_end_local, 'HH24:MI'),
    'priceCents', v_service.price_cents
  );
exception
  when exclusion_violation then
    raise exception 'Esse horário acabou de ser reservado. Escolha outro horário.';
end;
$$;

create or replace function public.agenda_cancel_booking(p_booking_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.agenda_is_admin() then
    raise exception 'Acesso administrativo necessário.' using errcode = '42501';
  end if;

  update public.agenda_bookings
  set status = 'cancelled'
  where id = p_booking_id and status = 'confirmed';

  if not found then
    raise exception 'Agendamento não encontrado ou já cancelado.';
  end if;
end;
$$;

revoke all on function public.agenda_is_admin() from public;
revoke all on function public.agenda_available_slots(date, text, text) from public;
revoke all on function public.agenda_create_booking(text, text, text, text, date, text, text) from public;
revoke all on function public.agenda_cancel_booking(uuid) from public;
grant execute on function public.agenda_is_admin() to anon, authenticated;
grant execute on function public.agenda_available_slots(date, text, text) to anon, authenticated;
grant execute on function public.agenda_create_booking(text, text, text, text, date, text, text) to anon, authenticated;
grant execute on function public.agenda_cancel_booking(uuid) to authenticated;
