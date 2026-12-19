import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { ArrowLeft, ArrowRight, CalendarDays, LogOut, ShieldCheck, Trash2, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cancelAdminBooking, hasAdminSession, listAdminBookings, signInAdmin, signOutAdmin } from '../lib/agenda';
import { isSupabaseConfigured } from '../lib/supabase';
import { adminLoginSchema, type AdminLoginValues } from '../lib/validation';
import { businessConfig } from '../lib/business';
import PageMeta from '../components/PageMeta';

function money(cents: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
}

function minuteToTime(minutes: number) {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

type AdminBooking = Awaited<ReturnType<typeof listAdminBookings>>[number];

export default function AdminPage() {
  const queryClient = useQueryClient();
  const [date, setDate] = useState('');
  const [actionError, setActionError] = useState('');
  const sessionQuery = useQuery({ queryKey: ['admin-session'], queryFn: hasAdminSession, enabled: isSupabaseConfigured, retry: false });
  const bookingsQuery = useQuery({ queryKey: ['admin-bookings', date], queryFn: () => listAdminBookings(date), enabled: Boolean(sessionQuery.data && date), retry: false });
  const loginForm = useForm<AdminLoginValues>({ resolver: zodResolver(adminLoginSchema), defaultValues: { email: '', password: '' } });

  useEffect(() => {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    setDate(today);
  }, []);

  const loginMutation = useMutation({
    mutationFn: ({ email, password }: AdminLoginValues) => signInAdmin(email, password),
    onSuccess: async () => {
      loginForm.reset({ email: loginForm.getValues('email'), password: '' });
      setActionError('');
      await queryClient.invalidateQueries({ queryKey: ['admin-session'] });
    },
    onError: (error: unknown) => setActionError(error instanceof Error ? error.message : 'Não foi possível entrar.'),
  });

  const cancelMutation = useMutation({
    mutationFn: cancelAdminBooking,
    onSuccess: async () => {
      setActionError('');
      await queryClient.invalidateQueries({ queryKey: ['admin-bookings', date] });
    },
    onError: (error: unknown) => setActionError(error instanceof Error ? error.message : 'Não foi possível cancelar o horário.'),
  });

  async function submitLogin(values: AdminLoginValues) {
    await loginMutation.mutateAsync({ email: values.email.trim(), password: values.password });
  }

  async function logout() {
    try {
      await signOutAdmin();
      await queryClient.invalidateQueries({ queryKey: ['admin-session'] });
      await queryClient.removeQueries({ queryKey: ['admin-bookings'] });
      setActionError('');
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Não foi possível encerrar a sessão.');
    }
  }

  const confirmedCount = (bookingsQuery.data ?? []).filter((booking) => booking.status === 'confirmed').length;

  return <>
    <PageMeta title="Área administrativa" description="Acesso seguro à agenda administrativa da Barberestilo." />
    <section className="admin-page-heading"><Link to="/" className="admin-back-link"><ArrowLeft size={16} /> Voltar ao site</Link><p className="eyebrow dark-eyebrow">{businessConfig.name.toUpperCase()} · ÁREA RESTRITA</p><h1>Agenda <em>administrativa.</em></h1></section>
    <section className="admin-page-wrap section-wrap">
      {!isSupabaseConfigured ? <div className="admin-config-message"><ShieldCheck size={24} /><h2>Conexão ainda não configurada</h2><p>Preencha as variáveis públicas do Supabase em `.env.local` para habilitar a autenticação administrativa.</p></div> : sessionQuery.isPending ? <div className="admin-config-message" role="status"><span className="spinner" /> Verificando a sessão…</div> : sessionQuery.isError ? <div className="admin-config-message"><h2>Não foi possível verificar a sessão</h2><p>Tente recarregar depois de confirmar a configuração do Supabase.</p></div> : !sessionQuery.data ? (
        <div className="admin-login-card"><span className="admin-login-icon"><UserRound size={22} /></span><p className="eyebrow dark-eyebrow">ACESSO RESTRITO</p><h2>Entre na agenda.</h2><p>Acesso disponível apenas para contas autorizadas no banco.</p><form onSubmit={loginForm.handleSubmit(submitLogin)} noValidate><label className="field-new"><span>E-mail</span><input type="email" autoComplete="username" aria-invalid={Boolean(loginForm.formState.errors.email)} {...loginForm.register('email')} />{loginForm.formState.errors.email && <small className="field-error">{loginForm.formState.errors.email.message}</small>}</label><label className="field-new"><span>Senha</span><input type="password" autoComplete="current-password" aria-invalid={Boolean(loginForm.formState.errors.password)} {...loginForm.register('password')} />{loginForm.formState.errors.password && <small className="field-error">{loginForm.formState.errors.password.message}</small>}</label>{actionError && <div className="booking-feedback error" role="alert">{actionError}</div>}<button className="button button-gold" type="submit" disabled={loginMutation.isPending}>{loginMutation.isPending ? 'Validando…' : <>Entrar <ArrowRight size={16} /></>}</button></form></div>
      ) : (
        <div className="admin-agenda-card"><div className="admin-agenda-heading"><div><p className="eyebrow dark-eyebrow">ATENDIMENTOS DO DIA</p><h2>Agenda em foco.</h2><p>Os dados abaixo são lidos diretamente do Supabase.</p></div><button type="button" className="admin-logout-button" onClick={logout}><LogOut size={15} /> Sair</button></div><div className="admin-date-control"><label><CalendarDays size={16} /><span className="sr-only">Data da agenda</span><input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label><strong>{confirmedCount} confirmados</strong></div>{actionError && <div className="booking-feedback error" role="alert">{actionError}</div>}{bookingsQuery.isPending ? <div className="booking-state" role="status"><span className="spinner" /> Carregando agenda…</div> : bookingsQuery.isError ? <div className="empty-catalog"><h3>Agenda indisponível</h3><p>Não foi possível carregar os atendimentos. Verifique as permissões e tente novamente.</p></div> : bookingsQuery.data?.length ? <div className="admin-booking-list">{bookingsQuery.data.map((booking: AdminBooking) => <article className={`admin-booking-row${booking.status === 'cancelled' ? ' is-cancelled' : ''}`} key={booking.id}><div className="admin-booking-time"><strong>{minuteToTime(booking.startMinute)}</strong><small>até {minuteToTime(booking.endMinute)}</small></div><div className="admin-booking-details"><div><h3>{booking.customerName}</h3><span className={`admin-status ${booking.status}`}>{booking.status === 'confirmed' ? 'Confirmado' : 'Cancelado'}</span></div><p>{booking.service} · {booking.barber}</p><small>{booking.customerPhone}{booking.notes ? ` · ${booking.notes}` : ''}</small></div><div className="admin-booking-actions"><strong>{money(booking.priceCents)}</strong>{booking.status === 'confirmed' && <button type="button" aria-label={`Cancelar reserva de ${booking.customerName}`} disabled={cancelMutation.isPending} onClick={() => { if (window.confirm(`Cancelar o horário de ${booking.customerName} às ${minuteToTime(booking.startMinute)}?`)) void cancelMutation.mutateAsync(booking.id); }}><Trash2 size={15} /> Cancelar</button>}</div></article>)}</div> : <div className="admin-empty"><CalendarDays size={27} /><h3>Nenhum atendimento nessa data.</h3><p>Novas reservas confirmadas aparecem aqui.</p></div>}</div>
      )}
    </section>
  </>;
}
