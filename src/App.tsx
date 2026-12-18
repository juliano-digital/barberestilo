import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  CalendarCheck2,
  CalendarDays,
  Check,
  ChevronRight,
  Clock3,
  LogOut,
  Scissors,
  ShieldCheck,
  Trash2,
  UserRound,
} from 'lucide-react';
import {
  cancelAdminBooking,
  createBooking,
  hasAdminSession,
  listAdminBookings,
  loadAvailability,
  loadCatalog,
  signInAdmin,
  signOutAdmin,
} from './lib/agenda';
import { dateInZone } from './lib/agenda-utils.ts';
import { isSupabaseConfigured } from './lib/supabase';

type Service = {
  id: string;
  name: string;
  description: string;
  durationMinutes: number;
  priceCents: number;
};

type Barber = { id: string; name: string; title: string; initials: string };
type Catalog = {
  business: { name: string; today: string; maxDate: string; openingHours: string };
  services: Service[];
  barbers: Barber[];
};
type Slot = { time: string; startMinute: number };
type BookingConfirmation = {
  id: string;
  customerName: string;
  service: string;
  barber: string;
  date: string;
  time: string;
  endTime: string;
  priceCents: number;
};
type AdminBooking = {
  id: string;
  customerName: string;
  customerPhone: string;
  date: string;
  time: string;
  endTime: string;
  status: 'confirmed' | 'cancelled';
  notes: string;
  service: string;
  priceCents: number;
  barber: string;
};

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

function money(cents: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
}

function readableDate(date: string, options?: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('pt-BR', options || { weekday: 'long', day: 'numeric', month: 'long' })
    .format(new Date(`${date}T12:00:00`));
}

function durationLabel(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  return remaining ? `${hours}h ${remaining}min` : `${hours}h`;
}

export default function App() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [catalogError, setCatalogError] = useState('');
  const [screen, setScreen] = useState<'booking' | 'admin'>('booking');
  const [serviceId, setServiceId] = useState('');
  const [barberId, setBarberId] = useState('');
  const [date, setDate] = useState('');
  const [slots, setSlots] = useState<Slot[]>([]);
  const [availabilityRequest, setAvailabilityRequest] = useState(0);
  const [selectedTime, setSelectedTime] = useState('');
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [availabilityError, setAvailabilityError] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<BookingConfirmation | null>(null);

  useEffect(() => {
    loadCatalog()
      .then((data) => {
        setCatalog(data);
        setDate(data.business.today);
        setServiceId(data.services.find((service) => service.id === 'corte')?.id || data.services[0]?.id || '');
        setBarberId(data.barbers[0]?.id || '');
      })
      .catch((error: unknown) => setCatalogError(errorMessage(error, 'Não foi possível carregar a agenda.')));
  }, []);

  useEffect(() => {
    if (!serviceId || !barberId || !date || screen !== 'booking' || confirmation) return;
    let active = true;
    setLoadingSlots(true);
    setAvailabilityError('');
    setSelectedTime('');
    loadAvailability(date, serviceId, barberId)
      .then((result) => { if (active) setSlots(result); })
      .catch((error: unknown) => {
        if (active) {
          setSlots([]);
          setAvailabilityError(errorMessage(error, 'Não foi possível consultar os horários.'));
        }
      })
      .finally(() => { if (active) setLoadingSlots(false); });
    return () => { active = false; };
  }, [serviceId, barberId, date, screen, confirmation, availabilityRequest]);

  const selectedService = useMemo(() => catalog?.services.find((item) => item.id === serviceId), [catalog, serviceId]);
  const selectedBarber = useMemo(() => catalog?.barbers.find((item) => item.id === barberId), [catalog, barberId]);

  async function submitBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError('');
    if (!selectedTime) {
      setFormError('Escolha um horário para continuar.');
      return;
    }
    setSubmitting(true);
    try {
      const result = await createBooking({ customerName, customerPhone, serviceId, barberId, date, time: selectedTime, notes });
      setConfirmation(result as BookingConfirmation);
    } catch (error) {
      const message = errorMessage(error, 'Não foi possível concluir o agendamento.');
      setFormError(message);
      if (/reservad|horário|horario/i.test(message)) {
        setSelectedTime('');
        setAvailabilityRequest((current) => current + 1);
      }
    } finally {
      setSubmitting(false);
    }
  }

  function startNewBooking() {
    setConfirmation(null);
    setCustomerName('');
    setCustomerPhone('');
    setNotes('');
    setSelectedTime('');
    setFormError('');
  }

  if (screen === 'admin') {
    return <AdminPanel businessName={catalog?.business.name || 'Barbearia'} today={catalog?.business.today || ''} onBack={() => setScreen('booking')} />;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#inicio" aria-label={`${catalog?.business.name || 'Barbearia'} — início`}>
          <span className="brand-mark"><Scissors size={20} strokeWidth={1.8} /></span>
          <span className="brand-name">{catalog?.business.name || 'BARBEARIA'}<small>ESTILO COM HORA MARCADA</small></span>
        </a>
        <div className="topbar-right">
          <span className="open-label"><span className="status-dot" /> Agendamentos abertos</span>
          <button type="button" className="admin-link" onClick={() => setScreen('admin')}><ShieldCheck size={16} /> Área do barbeiro</button>
        </div>
      </header>

      <main id="inicio" className="booking-layout">
        <section className="intro-panel" aria-labelledby="intro-title">
          <div className="intro-topline"><span className="eyebrow-light"><span className="eyebrow-rule" /> EXPERIÊNCIA, SEM ESPERA</span><span className="intro-index">01 / 02</span></div>
          <div className="intro-copy">
            <p className="intro-kicker">Seu tempo merece cuidado.</p>
            <h1 id="intro-title">Um bom corte<br />muda o <em>dia.</em></h1>
            <p className="intro-description">Escolha seu serviço, encontre o melhor horário e deixe o resto com a gente.</p>
          </div>
          <div className="intro-footer">
            <div className="hours-icon"><Clock3 size={18} /></div>
            <div><span className="intro-footer-label">NOSSO HORÁRIO</span><p>{catalog?.business.openingHours || 'Segunda a sábado, das 9h às 19h'}</p></div>
          </div>
          <div className="intro-decoration" aria-hidden="true"><Scissors size={196} strokeWidth={0.55} /></div>
        </section>

        <section className="form-panel" aria-labelledby="booking-title">
          <div className="form-heading">
            <div><span className="eyebrow">RESERVA ONLINE</span><h2 id="booking-title">Reserve seu horário</h2><p>Leva menos de um minuto.</p></div>
            <span className="step-pill"><span>1</span> de 1</span>
          </div>

          {catalogError ? <div className="alert alert-error" role="alert">{catalogError}</div> : !catalog ? (
            <div className="loading-state" aria-live="polite"><span className="spinner" /> Carregando serviços…</div>
          ) : confirmation ? (
            <div className="confirmation" role="status">
              <span className="confirmation-icon"><Check size={28} /></span>
              <span className="eyebrow">HORÁRIO CONFIRMADO</span>
              <h3>Está marcado, {confirmation.customerName.split(' ')[0]}.</h3>
              <p className="confirmation-copy">Seu horário já está reservado. Esperamos você!</p>
              <div className="confirmation-card">
                <div className="confirmation-date"><CalendarCheck2 size={19} /><div><strong>{readableDate(confirmation.date)}</strong><span>{confirmation.time} – {confirmation.endTime}</span></div></div>
                <div className="confirmation-line"><span>{confirmation.service} · {confirmation.barber}</span><strong>{money(confirmation.priceCents)}</strong></div>
              </div>
              <button className="button button-secondary confirmation-new" type="button" onClick={startNewBooking}>Agendar outro horário <ChevronRight size={17} /></button>
              <p className="small-note">Se precisar alterar, fale diretamente com a barbearia.</p>
            </div>
          ) : (
            <form className="booking-form" onSubmit={submitBooking}>
              <fieldset className="form-section">
                <legend><span className="section-number">01</span> Escolha o serviço</legend>
                <div className="service-grid">
                  {catalog.services.map((service) => (
                    <button type="button" key={service.id} className={`service-card${service.id === serviceId ? ' selected' : ''}`} aria-pressed={service.id === serviceId} onClick={() => setServiceId(service.id)}>
                      <span className="service-card-top"><span className="service-name">{service.name}</span><span className="service-check"><Check size={13} /></span></span>
                      <span className="service-description">{service.description}</span>
                      <span className="service-meta"><span><Clock3 size={13} /> {durationLabel(service.durationMinutes)}</span><strong>{money(service.priceCents)}</strong></span>
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="form-section barber-section">
                <legend><span className="section-number">02</span> Quem vai cuidar de você?</legend>
                <div className="barber-list">
                  {catalog.barbers.map((barber) => (
                    <button type="button" key={barber.id} className={`barber-option${barber.id === barberId ? ' selected' : ''}`} aria-pressed={barber.id === barberId} onClick={() => setBarberId(barber.id)}>
                      <span className="avatar">{barber.initials}</span><span className="barber-copy"><strong>{barber.name}</strong><small>{barber.title}</small></span>
                      <span className="barber-check"><Check size={13} /></span>
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="form-section time-section">
                <legend><span className="section-number">03</span> Escolha data e horário</legend>
                <label className="date-control"><CalendarDays size={17} /><span className="sr-only">Data do agendamento</span><input type="date" value={date} min={catalog.business.today} max={catalog.business.maxDate} onChange={(event) => setDate(event.target.value)} required /></label>
                <div className="slots-heading"><span>HORÁRIOS DISPONÍVEIS</span>{date && <span>{readableDate(date, { day: 'numeric', month: 'short' })}</span>}</div>
                {loadingSlots ? <div className="slots-feedback" aria-live="polite"><span className="spinner small" /> Procurando horários livres…</div> : availabilityError ? <div className="slots-feedback slots-error" role="alert">{availabilityError}</div> : slots.length ? (
                  <div className="slot-grid" role="group" aria-label="Horários disponíveis">
                    {slots.map((slot) => <button className={`slot-button${selectedTime === slot.time ? ' selected' : ''}`} type="button" key={slot.time} aria-pressed={selectedTime === slot.time} onClick={() => setSelectedTime(slot.time)}>{slot.time}</button>)}
                  </div>
                ) : <div className="slots-feedback">Não há horários livres nessa data. Tente outro dia.</div>}
              </fieldset>

              <fieldset className="form-section details-section">
                <legend><span className="section-number">04</span> Seus dados</legend>
                <div className="customer-fields">
                  <label className="field"><span>Seu nome</span><input name="customerName" autoComplete="name" placeholder="Como podemos chamar você?" value={customerName} onChange={(event) => setCustomerName(event.target.value)} minLength={2} maxLength={80} required /></label>
                  <label className="field"><span>WhatsApp ou telefone</span><input name="customerPhone" type="tel" inputMode="tel" autoComplete="tel" placeholder="(51) 99999-9999" value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} minLength={10} maxLength={24} required /></label>
                  <label className="field notes-field"><span>Observação (opcional)</span><input name="notes" placeholder="Algum detalhe para o barbeiro?" value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={300} /></label>
                </div>
              </fieldset>

              {formError && <div className="alert alert-error" role="alert">{formError}</div>}
              <button className="button button-primary submit-button" type="submit" disabled={submitting || loadingSlots || !selectedTime || !selectedService || !selectedBarber}>
                {submitting ? <><span className="spinner button-spinner" /> Reservando…</> : <>Confirmar agendamento <ChevronRight size={18} /></>}
              </button>
              <p className="privacy-note"><ShieldCheck size={14} /> Seus dados são usados apenas para organizar seu atendimento.</p>
            </form>
          )}
        </section>
      </main>
      <footer className="page-footer"><span>FEITO PARA VOCÊ SAIR NO SEU MELHOR.</span><span>© {new Date().getFullYear()} {catalog?.business.name || 'BARBEARIA'}</span></footer>
    </div>
  );
}

function AdminPanel({ businessName, today, onBack }: { businessName: string; today: string; onBack: () => void }) {
  const [authenticated, setAuthenticated] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [date, setDate] = useState(today || dateInZone(new Date()));
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [loading, setLoading] = useState(false);
  const [cancelling, setCancelling] = useState('');

  useEffect(() => {
    if (today) setDate(today);
  }, [today]);

  useEffect(() => {
    let active = true;
    if (!isSupabaseConfigured) {
      setError('Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no arquivo .env.local.');
      setCheckingSession(false);
      return () => { active = false; };
    }
    hasAdminSession()
      .then((allowed) => { if (active) setAuthenticated(allowed); })
      .catch((reason: unknown) => {
        if (active) {
          setAuthenticated(false);
          setError(errorMessage(reason, 'Não foi possível verificar o acesso administrativo.'));
        }
      })
      .finally(() => { if (active) setCheckingSession(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!authenticated || !date) return;
    let active = true;
    setLoading(true);
    listAdminBookings(date)
      .then((data) => { if (active) { setBookings(data); setError(''); } })
      .catch((requestError: unknown) => {
        if (active) {
          setError(errorMessage(requestError, 'Não foi possível carregar a agenda.'));
          setBookings([]);
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [authenticated, date]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    try {
      await signInAdmin(email, password);
      setAuthenticated(true);
      setPassword('');
    } catch (reason) {
      setError(errorMessage(reason, 'E-mail ou senha inválidos.'));
    }
  }

  async function cancelBooking(booking: AdminBooking) {
    if (!window.confirm(`Cancelar o horário de ${booking.customerName} às ${booking.time}?`)) return;
    setCancelling(booking.id);
    try {
      await cancelAdminBooking(booking.id);
      setBookings((current) => current.map((item) => item.id === booking.id ? { ...item, status: 'cancelled' } : item));
    } catch (requestError) {
      setError(errorMessage(requestError, 'Não foi possível cancelar esse agendamento.'));
    } finally {
      setCancelling('');
    }
  }

  async function signOut() {
    try {
      await signOutAdmin();
    } catch (requestError) {
      setError(errorMessage(requestError, 'Não foi possível encerrar a sessão.'));
    } finally {
      setAuthenticated(false);
    }
  }

  return (
    <div className="admin-shell">
      <header className="admin-topbar"><button className="back-button" type="button" onClick={onBack}><ArrowLeft size={17} /> Voltar ao agendamento</button><a className="brand" href="#admin"><span className="brand-mark"><Scissors size={20} /></span><span className="brand-name">{businessName}<small>PAINEL DE GESTÃO</small></span></a><span className="admin-top-spacer" /></header>
      <main className="admin-main" id="admin">
        {checkingSession ? <div className="admin-loading"><span className="spinner" /> Verificando acesso…</div> : authenticated ? (
          <section className="admin-card">
            <div className="admin-heading"><div><span className="eyebrow">AGENDA DA BARBEARIA</span><h1>Seus atendimentos</h1><p>Consulte a agenda e gerencie as reservas.</p></div><button type="button" className="admin-logout" onClick={signOut}><LogOut size={16} /> Sair</button></div>
            <div className="admin-date-row"><label className="date-control"><CalendarDays size={17} /><span className="sr-only">Data da agenda</span><input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label><span className="booking-count">{bookings.filter((item) => item.status === 'confirmed').length} confirmados</span></div>
            {error && <div className="alert alert-error" role="alert">{error}</div>}
            {loading ? <div className="admin-loading"><span className="spinner" /> Carregando agenda…</div> : bookings.length ? (
              <div className="admin-bookings">
                {bookings.map((booking) => (
                  <article className={`admin-booking${booking.status === 'cancelled' ? ' cancelled' : ''}`} key={booking.id}>
                    <div className="booking-time"><strong>{booking.time}</strong><span>até {booking.endTime}</span></div>
                    <div className="admin-booking-main"><div className="admin-booking-title"><h2>{booking.customerName}</h2><span className={`status-badge ${booking.status}`}>{booking.status === 'confirmed' ? 'Confirmado' : 'Cancelado'}</span></div><p>{booking.service} · com {booking.barber}</p><div className="admin-contact"><span>{booking.customerPhone}</span>{booking.notes && <span>· {booking.notes}</span>}</div></div>
                    <div className="admin-booking-end"><strong>{money(booking.priceCents)}</strong>{booking.status === 'confirmed' && <button type="button" className="cancel-button" aria-label={`Cancelar horário de ${booking.customerName}`} disabled={cancelling === booking.id} onClick={() => cancelBooking(booking)}><Trash2 size={16} /> Cancelar</button>}</div>
                  </article>
                ))}
              </div>
            ) : <div className="empty-agenda"><span><CalendarDays size={24} /></span><h2>Nenhum horário nessa data</h2><p>Os novos agendamentos vão aparecer aqui.</p></div>}
          </section>
        ) : (
          <section className="admin-card login-card">
            <div className="login-symbol"><UserRound size={24} /></div><span className="eyebrow">ACESSO RESTRITO</span><h1>Área do barbeiro</h1><p>Entre com o e-mail e senha administrativos para abrir a agenda.</p>
            <form className="login-form" onSubmit={signIn}><label className="field"><span>E-mail</span><input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required /></label><label className="field"><span>Senha</span><input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>{error && <div className="alert alert-error" role="alert">{error}</div>}<button className="button button-primary" type="submit">Entrar na agenda <ChevronRight size={18} /></button></form>
            <button type="button" className="login-back" onClick={onBack}><ArrowLeft size={15} /> Voltar para reservas</button>
          </section>
        )}
      </main>
      <footer className="page-footer"><span>ACESSO SEGURO À AGENDA.</span><span>© {new Date().getFullYear()} {businessName}</span></footer>
    </div>
  );
}
