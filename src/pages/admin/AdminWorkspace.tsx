import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, FileText, LogOut, Scissors, Settings2, Trash2, UserRound } from 'lucide-react';
import { cancelAdminBooking, listAdminBookings } from '../../lib/agenda';
import AdminContentPanel from './AdminContentPanel';
import AdminServicesPanel from './AdminServicesPanel';
import AdminProfessionalsPanel from './AdminProfessionalsPanel';
import AdminSettingsPanel from './AdminSettingsPanel';

function money(cents: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
}
function minuteToTime(minutes: number) {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}
type AdminBooking = Awaited<ReturnType<typeof listAdminBookings>>[number];
type AdminTab = 'agenda' | 'conteudo' | 'servicos' | 'profissionais' | 'configuracoes';
const tabs: { id: AdminTab; label: string; icon: typeof CalendarDays }[] = [
  { id: 'agenda', label: 'Agenda', icon: CalendarDays },
  { id: 'conteudo', label: 'Conteúdo do site', icon: FileText },
  { id: 'servicos', label: 'Serviços', icon: Scissors },
  { id: 'profissionais', label: 'Profissionais', icon: UserRound },
  { id: 'configuracoes', label: 'Configurações', icon: Settings2 },
];

export default function AdminWorkspace({ onLogout }: { onLogout: () => void }) {
  const queryClient = useQueryClient();
  const [date, setDate] = useState('');
  const [actionError, setActionError] = useState('');
  const [activeTab, setActiveTab] = useState<AdminTab>('agenda');
  useEffect(() => {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    setDate(today);
  }, []);
  const bookingsQuery = useQuery({ queryKey: ['admin-bookings', date], queryFn: () => listAdminBookings(date), enabled: Boolean(date), retry: false });
  const cancelMutation = useMutation({
    mutationFn: cancelAdminBooking,
    onSuccess: async () => {
      setActionError('');
      await queryClient.invalidateQueries({ queryKey: ['admin-bookings', date] });
    },
    onError: (error: unknown) => setActionError(error instanceof Error ? error.message : 'Não foi possível cancelar o horário.'),
  });
  const confirmedCount = (bookingsQuery.data ?? []).filter((booking) => booking.status === 'confirmed').length;

  return <div className="admin-agenda-card">
    <div className="admin-agenda-heading"><div><p className="eyebrow dark-eyebrow">ADMINISTRAÇÃO · DADOS DO SUPABASE</p><h2>Central Barberestilo.</h2><p>Gerencie o que aparece no site e as configurações operacionais.</p></div><button type="button" className="admin-logout-button" onClick={onLogout}><LogOut size={15} /> Sair</button></div>
    <nav className="admin-tabs" aria-label="Seções administrativas" role="tablist">
      {tabs.map(({ id, label, icon: Icon }) => <button type="button" role="tab" aria-selected={activeTab === id} className={activeTab === id ? 'active' : ''} key={id} onClick={() => { setActiveTab(id); setActionError(''); }}><Icon size={15} /> {label}</button>)}
    </nav>
    {activeTab === 'agenda' ? <div className="admin-agenda-content"><div className="admin-date-control"><label><CalendarDays size={16} /><span className="sr-only">Data da agenda</span><input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label><strong>{confirmedCount} confirmados</strong></div>{actionError && <div className="booking-feedback error" role="alert">{actionError}</div>}{bookingsQuery.isPending ? <div className="booking-state" role="status"><span className="spinner" /> Carregando agenda…</div> : bookingsQuery.isError ? <div className="empty-catalog"><h3>Agenda indisponível</h3><p>Não foi possível carregar os atendimentos. Verifique as permissões e tente novamente.</p></div> : bookingsQuery.data?.length ? <div className="admin-booking-list">{bookingsQuery.data.map((booking: AdminBooking) => <article className={`admin-booking-row${booking.status === 'cancelled' ? ' is-cancelled' : ''}`} key={booking.id}><div className="admin-booking-time"><strong>{minuteToTime(booking.startMinute)}</strong><small>até {minuteToTime(booking.endMinute)}</small></div><div className="admin-booking-details"><div><h3>{booking.customerName}</h3><span className={`admin-status ${booking.status}`}>{booking.status === 'confirmed' ? 'Confirmado' : 'Cancelado'}</span></div><p>{booking.service} · {booking.barber}</p><small>{booking.customerPhone}{booking.notes ? ` · ${booking.notes}` : ''}</small></div><div className="admin-booking-actions"><strong>{money(booking.priceCents)}</strong>{booking.status === 'confirmed' && <button type="button" aria-label={`Cancelar reserva de ${booking.customerName}`} disabled={cancelMutation.isPending} onClick={() => { if (window.confirm(`Cancelar o horário de ${booking.customerName} às ${minuteToTime(booking.startMinute)}?`)) void cancelMutation.mutateAsync(booking.id); }}><Trash2 size={15} /> Cancelar</button>}</div></article>)}</div> : <div className="admin-empty"><CalendarDays size={27} /><h3>Nenhum atendimento nessa data.</h3><p>Novas reservas confirmadas aparecem aqui.</p></div>}</div>
      : activeTab === 'conteudo' ? <AdminContentPanel />
      : activeTab === 'servicos' ? <AdminServicesPanel />
      : activeTab === 'profissionais' ? <AdminProfessionalsPanel />
      : <AdminSettingsPanel />}
  </div>;
}
