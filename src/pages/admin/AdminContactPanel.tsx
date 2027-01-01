import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { isValidInstagramHandle, normalizeInstagramHandle } from '../../lib/business';
import { formatMinuteInput, loadAdminSettings, parseMinuteInput, saveAdminBusinessHours, saveAdminContactSettings, type AdminContactPayload, type BusinessHour } from '../../lib/admin';

const days = [
  { id: 1, name: 'Segunda-feira' }, { id: 2, name: 'Terça-feira' }, { id: 3, name: 'Quarta-feira' },
  { id: 4, name: 'Quinta-feira' }, { id: 5, name: 'Sexta-feira' }, { id: 6, name: 'Sábado' }, { id: 7, name: 'Domingo' },
];
type DayDraft = { closed: boolean; open: string; close: string };
function initialDays(hours: BusinessHour[] = []): Record<number, DayDraft> {
  return Object.fromEntries(days.map(({ id }) => {
    const row = hours.find((hour) => hour.iso_weekday === id);
    return [id, row ? { closed: row.is_closed, open: formatMinuteInput(row.open_minute), close: formatMinuteInput(row.close_minute) } : { closed: true, open: '', close: '' }];
  }));
}

export default function AdminContactPanel() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['admin-settings'], queryFn: loadAdminSettings, retry: false });
  const [form, setForm] = useState<AdminContactPayload | null>(null);
  const [week, setWeek] = useState<Record<number, DayDraft>>(initialDays());
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (!query.data) return;
    setForm({ phone: query.data.settings.phone, address: query.data.settings.address, city: query.data.settings.city, instagram: query.data.settings.instagram });
    setWeek(initialDays(query.data.hours));
  }, [query.data]);
  const saveMutation = useMutation({
    mutationFn: async ({ contact, hours }: { contact: AdminContactPayload; hours: BusinessHour[] }) => {
      await saveAdminContactSettings(contact);
      await saveAdminBusinessHours(hours);
    },
    onSuccess: async () => {
      setMessage('Contato e expediente salvos. Os canais e horários foram atualizados no site.');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-settings'] }),
        queryClient.invalidateQueries({ queryKey: ['business-settings'] }),
        queryClient.invalidateQueries({ queryKey: ['catalog'] }),
      ]);
    },
    onError: (error: unknown) => setMessage(error instanceof Error ? error.message : 'Não foi possível salvar contato e expediente.'),
  });

  function update<K extends keyof AdminContactPayload>(key: K, value: AdminContactPayload[K]) {
    setForm((current) => current ? { ...current, [key]: value } : current);
    setMessage('');
  }
  function updateDay(id: number, key: keyof DayDraft, value: string | boolean) {
    setWeek((current) => ({ ...current, [id]: { ...current[id], [key]: value } }));
    setMessage('');
  }
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form) return;
    if (form.phone && (form.phone.trim().length < 10 || form.phone.trim().length > 24)) { setMessage('Telefone deve conter entre 10 e 24 caracteres ou ficar em branco.'); return; }
    const instagram = normalizeInstagramHandle(form.instagram || '');
    if (instagram && !isValidInstagramHandle(instagram)) { setMessage('Informe um usuário do Instagram válido, sem espaços e com até 30 caracteres.'); return; }
    const hours: BusinessHour[] = [];
    for (const { id, name } of days) {
      const day = week[id];
      if (day.closed) { hours.push({ iso_weekday: id, is_closed: true, open_minute: null, close_minute: null }); continue; }
      const open = parseMinuteInput(day.open);
      const close = parseMinuteInput(day.close);
      if (open === null || close === null || open >= close || open > 1439) { setMessage(`Informe horários válidos para ${name}. Use HH:MM; o fechamento pode ser 24:00.`); return; }
      hours.push({ iso_weekday: id, is_closed: false, open_minute: open, close_minute: close });
    }
    void saveMutation.mutateAsync({
      contact: {
        phone: form.phone?.trim() || null,
        address: form.address?.trim() || null,
        city: form.city?.trim() || null,
        instagram: instagram || null,
      }, hours,
    });
  }

  if (query.isError) return <section className="admin-inline-error" role="alert"><strong>Dados de contato indisponíveis.</strong><p>Confirme se as migrations de configurações e do CMS foram executadas no Supabase.</p></section>;
  if (query.isPending || !form) return <section className="booking-state compact" role="status"><span className="spinner" /> Carregando contato e expediente…</section>;

  return <section className="admin-contact-card">
    <div className="admin-contact-heading"><div><p className="eyebrow dark-eyebrow">PÁGINA CONTATO · DADOS REAIS DO NEGÓCIO</p><h4>Canais, endereço e horários</h4><p>Esses dados também alimentam os links de contato no footer e a disponibilidade da agenda.</p></div></div>
    <form className="admin-settings-form" onSubmit={submit}>
      <section className="admin-settings-section"><h5>Informações de contato</h5><div className="admin-form-grid">
        <label className="field-new"><span>Telefone / WhatsApp (formato internacional)</span><input type="tel" value={form.phone || ''} maxLength={24} placeholder="+55…" onChange={(event) => update('phone', event.target.value)} /></label>
        <label className="field-new"><span>Instagram (usuário do perfil)</span><input value={form.instagram || ''} maxLength={31} placeholder="@perfil" onChange={(event) => update('instagram', event.target.value)} /></label>
        <label className="field-new"><span>Endereço</span><input value={form.address || ''} maxLength={240} onChange={(event) => update('address', event.target.value)} /></label>
        <label className="field-new"><span>Cidade</span><input value={form.city || ''} maxLength={100} onChange={(event) => update('city', event.target.value)} /></label>
      </div></section>
      <section className="admin-settings-section"><h5>Expediente semanal</h5><p>O horário aparece na página Contato e determina quando cada profissional pode receber reservas.</p><div className="admin-hours-table">
        {days.map(({ id, name }) => <div className="admin-hours-row" key={id}><strong>{name}</strong><label><input type="checkbox" checked={week[id]?.closed ?? true} onChange={(event) => updateDay(id, 'closed', event.target.checked)} /> Fechado</label><label className="admin-time-field"><span>Abertura</span><input type="text" inputMode="numeric" placeholder="09:00" value={week[id]?.open || ''} disabled={week[id]?.closed} onChange={(event) => updateDay(id, 'open', event.target.value)} /></label><label className="admin-time-field"><span>Fechamento</span><input type="text" inputMode="numeric" placeholder="18:00 ou 24:00" value={week[id]?.close || ''} disabled={week[id]?.closed} onChange={(event) => updateDay(id, 'close', event.target.value)} /></label></div>)}
      </div></section>
      {message && <div className={saveMutation.isError ? 'booking-feedback error' : 'booking-feedback'} role={saveMutation.isError ? 'alert' : 'status'}>{message}</div>}
      <div className="admin-form-actions"><span>Edite apenas informações confirmadas do estabelecimento.</span><button className="button button-gold" type="submit" disabled={saveMutation.isPending}>{saveMutation.isPending ? 'Salvando…' : <><Save size={15} /> Salvar contato e horários</>}</button></div>
    </form>
  </section>;
}
