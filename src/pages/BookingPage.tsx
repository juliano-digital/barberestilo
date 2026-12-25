import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useSearchParams } from 'react-router-dom';
import { ArrowRight, CalendarDays, Check, Scissors, ShieldCheck } from 'lucide-react';
import PageMeta from '../components/PageMeta';
import HaircutPreview, { HaircutPreviewCards } from '../components/HaircutPreview';
import { createBooking, loadAvailability, loadCatalog } from '../lib/agenda';
import type { HaircutStyle } from '../lib/haircut-styles';
import { isSiteSectionVisible, sectionContent, siteSectionStyle, useSiteSections } from '../lib/site-content';
import { bookingCustomerSchema, type BookingCustomerValues } from '../lib/validation';

function money(cents: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
}

function readableDate(date: string) {
  return new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${date}T12:00:00`));
}

export default function BookingPage() {
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const [serviceId, setServiceId] = useState('');
  const [barberId, setBarberId] = useState('');
  const [date, setDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [previewStyle, setPreviewStyle] = useState<HaircutStyle | null>(null);
  const [formError, setFormError] = useState('');
  const [confirmation, setConfirmation] = useState<Awaited<ReturnType<typeof createBooking>> | null>(null);
  const site = useSiteSections();
  const intro = sectionContent(site.data, 'booking.hero');
  const catalogQuery = useQuery({ queryKey: ['catalog'], queryFn: loadCatalog });
  const catalog = catalogQuery.data;
  const selectedService = catalog?.services.find((service) => service.id === serviceId);
  const selectedBarber = catalog?.barbers.find((barber) => barber.id === barberId);

  const customerForm = useForm<BookingCustomerValues>({
    resolver: zodResolver(bookingCustomerSchema),
    defaultValues: { customerName: '', customerPhone: '', notes: '' },
    mode: 'onBlur',
  });

  useEffect(() => {
    if (!catalog) return;
    if (!date) setDate(catalog.business.today);
    if (!serviceId) {
      const requestedService = searchParams.get('servico');
      setServiceId(catalog.services.find((service) => service.id === requestedService)?.id || catalog.services[0]?.id || '');
    }
    if (!barberId) {
      const requestedBarber = searchParams.get('profissional');
      setBarberId(catalog.barbers.find((barber) => barber.id === requestedBarber)?.id || catalog.barbers[0]?.id || '');
    }
  }, [catalog, date, serviceId, barberId, searchParams]);

  useEffect(() => { setSelectedTime(''); }, [serviceId, barberId, date]);

  const availabilityQuery = useQuery({
    queryKey: ['availability', date, serviceId, barberId],
    queryFn: () => loadAvailability(date, serviceId, barberId),
    enabled: Boolean(date && serviceId && barberId && !confirmation),
    staleTime: 10_000,
  });

  const bookingMutation = useMutation({
    mutationFn: createBooking,
    onSuccess: async (result) => {
      setConfirmation(result);
      setFormError('');
      await queryClient.invalidateQueries({ queryKey: ['availability'] });
    },
    onError: async (error: unknown) => {
      const message = error instanceof Error ? error.message : 'Não foi possível concluir o agendamento.';
      setFormError(message);
      if (/reservad|horário|horario|conflito/i.test(message)) await queryClient.invalidateQueries({ queryKey: ['availability'] });
    },
  });

  async function submitBooking(values: BookingCustomerValues) {
    setFormError('');
    if (!selectedTime || !selectedService || !selectedBarber) {
      setFormError('Escolha um serviço, profissional e horário disponível.');
      return;
    }
    await bookingMutation.mutateAsync({ ...values, serviceId, barberId, date, time: selectedTime });
  }

  function resetBooking() {
    setConfirmation(null);
    setSelectedTime('');
    setFormError('');
    customerForm.reset();
  }

  return <>
    <PageMeta title={intro.meta_title || 'Agendar horário'} description={intro.meta_description || 'Escolha serviço, profissional, data e horário para enviar uma reserva à Barberestilo.'} />
    {isSiteSectionVisible(site.data, 'booking.hero') && <section className="booking-page-intro cms-editable" style={siteSectionStyle(intro)}><div><p className="eyebrow"><span /> {intro.eyebrow}</p><h1>{intro.title}<br /><em>{intro.highlight}</em></h1><p>{intro.subtitle}</p></div><span className="booking-intro-symbol"><Scissors size={46} strokeWidth={1.1} /></span></section>}
    <section className="booking-page-wrap section-wrap">
      <div className="booking-progress"><span className={confirmation ? 'complete' : 'current'}>{confirmation ? <Check size={14} /> : '01'}</span><b /> <span className={confirmation ? 'current' : ''}>{confirmation ? '02' : 'RESERVA'}</span>{confirmation && <small>CONFIRMADA</small>}</div>
      <div className="booking-card">
        {catalogQuery.isPending ? <div className="booking-state" role="status"><span className="spinner" /> Carregando o catálogo…</div> : catalogQuery.isError ? <div className="empty-catalog"><h2>Agenda ainda não conectada</h2><p>Configure `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` para carregar o catálogo real. Nenhuma reserva será simulada.</p></div> : !catalog?.services.length || !catalog?.barbers.length ? <div className="empty-catalog"><h2>Agenda em configuração</h2><p>Antes de abrir reservas, cadastre e ative os serviços e profissionais reais no Supabase. Não mostramos preços, nomes ou horários fictícios.</p></div> : confirmation ? (
          <div className="booking-confirmation" role="status" aria-live="polite">
            <span className="confirm-check"><Check size={29} /></span><p className="eyebrow dark-eyebrow">RESERVA CONFIRMADA</p><h2>Está marcado, {confirmation.customerName.split(' ')[0]}.</h2><p className="confirm-description">Sua reserva foi registrada no sistema.</p>
            <div className="receipt-card"><div className="receipt-date"><CalendarDays size={21} /><div><strong>{readableDate(confirmation.date)}</strong><span>{confirmation.time}–{confirmation.endTime}</span></div></div><div className="receipt-row"><span>{confirmation.service}</span><strong>{money(confirmation.priceCents)}</strong></div><div className="receipt-row"><span>Profissional</span><strong>{confirmation.barber}</strong></div><small className="receipt-id">Código da reserva · {confirmation.id}</small></div>
            <button className="button button-dark" type="button" onClick={resetBooking}>Agendar outro horário <ArrowRight size={16} /></button>
          </div>
        ) : (
          <form className="booking-form-new" onSubmit={customerForm.handleSubmit(submitBooking)} noValidate>
            <div className="booking-heading"><div><p className="eyebrow dark-eyebrow">PASSO 1 · PREFERÊNCIAS</p><h2>Escolha seu atendimento.</h2><p>O catálogo abaixo vem da agenda configurada.</p></div><span className="booking-step-label">01 / 01</span></div>
            <fieldset className="booking-group"><legend><span>01</span> Serviço</legend><div className="booking-service-grid">{catalog.services.map((service) => <button type="button" key={service.id} className={`booking-service-card${service.id === serviceId ? ' selected' : ''}`} aria-pressed={service.id === serviceId} onClick={() => setServiceId(service.id)}><span className="booking-service-title">{service.name}<span className="selection-dot"><Check size={12} /></span></span><span className="booking-service-description">{service.description}</span><span className="booking-service-meta">{service.durationMinutes} min <strong>{money(service.priceCents)}</strong></span></button>)}</div><HaircutPreviewCards onPreview={setPreviewStyle} /></fieldset>
            <fieldset className="booking-group"><legend><span>02</span> Profissional</legend><div className="booking-barber-list">{catalog.barbers.map((barber) => <button type="button" key={barber.id} className={`booking-barber-card${barber.id === barberId ? ' selected' : ''}`} aria-pressed={barber.id === barberId} onClick={() => setBarberId(barber.id)}><span className="booking-avatar">{barber.initials}</span><span><strong>{barber.name}</strong><small>{barber.title}</small></span><span className="selection-dot"><Check size={12} /></span></button>)}</div></fieldset>
            <fieldset className="booking-group"><legend><span>03</span> Data e horário</legend><label className="booking-date-field"><CalendarDays size={17} /><span className="sr-only">Data do agendamento</span><input type="date" value={date} min={catalog.business.today} max={catalog.business.maxDate} onChange={(event) => setDate(event.target.value)} required /></label><div className="booking-slots-heading"><span>HORÁRIOS DISPONÍVEIS</span>{date && <span>{readableDate(date)}</span>}</div>{availabilityQuery.isPending ? <div className="booking-state compact" role="status"><span className="spinner" /> Consultando a agenda…</div> : availabilityQuery.isError ? <div className="booking-feedback error" role="alert">Não foi possível consultar os horários. Tente novamente em instantes.</div> : availabilityQuery.data?.length ? <div className="booking-slot-grid" role="group" aria-label="Horários disponíveis">{availabilityQuery.data.map((slot) => <button key={slot.time} type="button" className={selectedTime === slot.time ? 'selected' : ''} aria-pressed={selectedTime === slot.time} onClick={() => setSelectedTime(slot.time)}>{slot.time}</button>)}</div> : <div className="booking-feedback">Sem horários disponíveis para essa combinação. Experimente outra data ou profissional.</div>}</fieldset>
            <fieldset className="booking-group"><legend><span>04</span> Seus dados</legend><div className="booking-fields"><label className="field-new"><span>Nome</span><input autoComplete="name" placeholder="Como podemos chamar você?" aria-invalid={Boolean(customerForm.formState.errors.customerName)} {...customerForm.register('customerName')} />{customerForm.formState.errors.customerName && <small className="field-error">{customerForm.formState.errors.customerName.message}</small>}</label><label className="field-new"><span>WhatsApp ou telefone</span><input type="tel" inputMode="tel" autoComplete="tel" placeholder="(51) 99999-9999" aria-invalid={Boolean(customerForm.formState.errors.customerPhone)} {...customerForm.register('customerPhone')} />{customerForm.formState.errors.customerPhone && <small className="field-error">{customerForm.formState.errors.customerPhone.message}</small>}</label><label className="field-new field-full"><span>Observação <small>(opcional)</small></span><textarea rows={3} placeholder="Algum detalhe para o profissional?" aria-invalid={Boolean(customerForm.formState.errors.notes)} {...customerForm.register('notes')} />{customerForm.formState.errors.notes && <small className="field-error">{customerForm.formState.errors.notes.message}</small>}</label></div></fieldset>
            {formError && <div className="booking-feedback error" role="alert">{formError}</div>}
            <button className="button button-gold booking-submit" type="submit" disabled={bookingMutation.isPending || availabilityQuery.isPending || !selectedTime || !selectedService || !selectedBarber}>{bookingMutation.isPending ? <><span className="spinner dark-spinner" /> Enviando reserva…</> : <>Confirmar reserva <ArrowRight size={17} /></>}</button>
            <p className="booking-privacy"><ShieldCheck size={15} /> Nome, telefone e observação são usados para organizar este atendimento.</p>
            {previewStyle && <HaircutPreview style={previewStyle} onClose={() => setPreviewStyle(null)} />}
          </form>
        )}
      </div>
    </section>
  </>;
}
