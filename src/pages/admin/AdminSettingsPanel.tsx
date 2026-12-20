import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { formatMinuteInput, loadAdminSettings, parseMinuteInput, saveAdminSettings, type AdminSettings, type AdminSettingsPayload, type BusinessHour } from '../../lib/admin';
import AdminImageField from '../../components/admin/AdminImageField';

const days = [
  { id: 1, name: 'Segunda-feira' }, { id: 2, name: 'Terça-feira' }, { id: 3, name: 'Quarta-feira' },
  { id: 4, name: 'Quinta-feira' }, { id: 5, name: 'Sexta-feira' }, { id: 6, name: 'Sábado' }, { id: 7, name: 'Domingo' },
];
type DayDraft = { closed: boolean; open: string; close: string };
type SettingsDraft = Omit<AdminSettings, 'id'>;
function initialDays(hours: BusinessHour[] = []): Record<number, DayDraft> {
  return Object.fromEntries(days.map(({ id }) => {
    const row = hours.find((hour) => hour.iso_weekday === id);
    return [id, row ? { closed: row.is_closed, open: formatMinuteInput(row.open_minute), close: formatMinuteInput(row.close_minute) } : { closed: true, open: '', close: '' }];
  }));
}

export default function AdminSettingsPanel() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['admin-settings'], queryFn: loadAdminSettings, retry: false });
  const [form, setForm] = useState<SettingsDraft | null>(null);
  const [week, setWeek] = useState<Record<number, DayDraft>>(initialDays());
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (!query.data) return;
    const { settings, hours } = query.data;
    const { id: _id, ...settingsDraft } = settings;
    setForm(settingsDraft);
    setWeek(initialDays(hours));
  }, [query.data]);

  const saveMutation = useMutation({
    mutationFn: ({ settings, hours }: { settings: AdminSettingsPayload; hours: BusinessHour[] }) => saveAdminSettings(settings, hours),
    onSuccess: async () => {
      setMessage('Configurações salvas. A disponibilidade usa o fuso, expediente e regras atualizados.');
      await Promise.all([queryClient.invalidateQueries({ queryKey: ['admin-settings'] }), queryClient.invalidateQueries({ queryKey: ['business-settings'] }), queryClient.invalidateQueries({ queryKey: ['catalog'] })]);
    },
    onError: (error: unknown) => setMessage(error instanceof Error ? error.message : 'Não foi possível salvar as configurações.'),
  });

  function update<K extends keyof SettingsDraft>(key: K, value: SettingsDraft[K]) {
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
    if (form.business_name.trim().length < 2) { setMessage('Informe o nome do estabelecimento.'); return; }
    try { new Intl.DateTimeFormat('pt-BR', { timeZone: form.time_zone }).format(new Date()); }
    catch { setMessage('Informe um fuso horário IANA válido, por exemplo America/Sao_Paulo.'); return; }
    const numericRules: [string, number, number, number][] = [
      ['intervalo entre horários', form.booking_interval_minutes, 5, 120],
      ['horizonte de reservas', form.booking_horizon_days, 1, 365],
      ['antecedência mínima', form.minimum_advance_minutes, 0, 525600],
      ['intervalo após serviço', form.buffer_minutes, 0, 240],
    ];
    const invalid = numericRules.find(([, value, min, max]) => !Number.isInteger(Number(value)) || Number(value) < min || Number(value) > max);
    if (invalid) { setMessage(`Revise ${invalid[0]} (valor permitido: ${invalid[2]} a ${invalid[3]}).`); return; }
    if (form.phone && (form.phone.trim().length < 10 || form.phone.trim().length > 24)) { setMessage('Telefone deve conter entre 10 e 24 caracteres ou ficar em branco.'); return; }
    if (form.cancellation_deadline_minutes !== null && (!Number.isInteger(Number(form.cancellation_deadline_minutes)) || Number(form.cancellation_deadline_minutes) < 0 || Number(form.cancellation_deadline_minutes) > 525600)) { setMessage('Revise o prazo limite de cancelamento.'); return; }
    const hours: BusinessHour[] = [];
    for (const { id, name } of days) {
      const day = week[id];
      if (day.closed) { hours.push({ iso_weekday: id, is_closed: true, open_minute: null, close_minute: null }); continue; }
      const open = parseMinuteInput(day.open);
      const close = parseMinuteInput(day.close);
      if (open === null || close === null || open >= close || open > 1439) { setMessage(`Informe horários válidos para ${name}. Use HH:MM; o fechamento pode ser 24:00.`); return; }
      hours.push({ iso_weekday: id, is_closed: false, open_minute: open, close_minute: close });
    }
    const payload: AdminSettingsPayload = {
      ...form,
      business_name: form.business_name.trim(), time_zone: form.time_zone.trim(),
      phone: form.phone?.trim() || null, address: form.address?.trim() || null, city: form.city?.trim() || null,
      instagram: form.instagram?.trim().replace(/^@/, '') || null,
      cancellation_policy: form.cancellation_policy?.trim() || null,
      logo_url: form.logo_url?.trim() || null,
      brand_tagline: form.brand_tagline.trim(),
      cancellation_deadline_minutes: form.cancellation_deadline_minutes === null || form.cancellation_deadline_minutes === ('' as unknown as number) ? null : Number(form.cancellation_deadline_minutes),
      booking_interval_minutes: Number(form.booking_interval_minutes), booking_horizon_days: Number(form.booking_horizon_days),
      minimum_advance_minutes: Number(form.minimum_advance_minutes), buffer_minutes: Number(form.buffer_minutes),
    };
    void saveMutation.mutateAsync({ settings: payload, hours });
  }

  if (query.isError) return <div className="admin-inline-error" role="alert"><strong>Configurações indisponíveis.</strong><p>Execute a migration `202612200001_admin_cms_and_catalog.sql`, que habilita também os campos e o CRUD administrativo; recarregue após executar.</p></div>;
  if (query.isPending || !form) return <div className="booking-state compact" role="status"><span className="spinner" /> Carregando configurações…</div>;

  return <div className="admin-panel">
    <div className="admin-panel-intro"><div><p className="eyebrow dark-eyebrow">ESTABELECIMENTO · AGENDA</p><h2>Configurações do negócio.</h2><p>Preencha somente dados confirmados. Sem expediente configurado, a agenda não oferece horários.</p></div></div>
    <form className="admin-settings-form" onSubmit={submit}>
      <section className="admin-settings-section"><h3>Identidade e contato</h3><div className="admin-form-grid">
        <label className="field-new"><span>Nome do estabelecimento</span><input value={form.business_name} maxLength={80} required onChange={(event) => update('business_name', event.target.value)} /></label>
        <label className="field-new"><span>Frase de marca</span><input value={form.brand_tagline} maxLength={120} onChange={(event) => update('brand_tagline', event.target.value)} /></label>
        <label className="field-new"><span>Telefone / WhatsApp</span><input type="tel" value={form.phone || ''} maxLength={24} onChange={(event) => update('phone', event.target.value)} /></label>
        <label className="field-new"><span>Instagram (usuário, sem @)</span><input value={form.instagram || ''} maxLength={40} onChange={(event) => update('instagram', event.target.value)} /></label>
        <label className="field-new"><span>Endereço</span><input value={form.address || ''} maxLength={240} onChange={(event) => update('address', event.target.value)} /></label>
        <label className="field-new"><span>Cidade</span><input value={form.city || ''} maxLength={100} onChange={(event) => update('city', event.target.value)} /></label>
        <div className="field-full"><AdminImageField label="Logotipo do estabelecimento" value={form.logo_url || ''} onChange={(value) => update('logo_url', value || null)} folder="brand" /></div>
      </div></section>
      <section className="admin-settings-section"><h3>Regras de agendamento</h3><div className="admin-form-grid">
        <label className="field-new"><span>Fuso horário (IANA)</span><input value={form.time_zone} placeholder="America/Sao_Paulo" required onChange={(event) => update('time_zone', event.target.value)} /></label>
        <label className="field-new"><span>Intervalo entre opções (min)</span><input type="number" min="5" max="120" step="1" value={form.booking_interval_minutes} onChange={(event) => update('booking_interval_minutes', Number(event.target.value))} /></label>
        <label className="field-new"><span>Antecedência mínima (min)</span><input type="number" min="0" max="525600" value={form.minimum_advance_minutes} onChange={(event) => update('minimum_advance_minutes', Number(event.target.value))} /></label>
        <label className="field-new"><span>Horizonte de reservas (dias)</span><input type="number" min="1" max="365" value={form.booking_horizon_days} onChange={(event) => update('booking_horizon_days', Number(event.target.value))} /></label>
        <label className="field-new"><span>Intervalo após atendimento (min)</span><input type="number" min="0" max="240" value={form.buffer_minutes} onChange={(event) => update('buffer_minutes', Number(event.target.value))} /></label>
        <label className="field-new"><span>Prazo limite para cancelar (min; vazio = sem regra)</span><input type="number" min="0" max="525600" value={form.cancellation_deadline_minutes ?? ''} onChange={(event) => update('cancellation_deadline_minutes', event.target.value === '' ? null : Number(event.target.value))} /></label>
        <label className="field-new field-full"><span>Política de cancelamento / reagendamento</span><textarea rows={3} maxLength={1000} value={form.cancellation_policy || ''} onChange={(event) => update('cancellation_policy', event.target.value)} /></label>
      </div></section>
      <section className="admin-settings-section"><h3>Expediente semanal da barbearia</h3><p>Informe horários oficiais. Dias marcados como fechados não liberam reservas.</p><div className="admin-hours-table">
        {days.map(({ id, name }) => <div className="admin-hours-row" key={id}><strong>{name}</strong><label><input type="checkbox" checked={week[id]?.closed ?? true} onChange={(event) => updateDay(id, 'closed', event.target.checked)} /> Fechado</label><label className="admin-time-field"><span>Abertura</span><input type="text" inputMode="numeric" placeholder="09:00" value={week[id]?.open || ''} disabled={week[id]?.closed} onChange={(event) => updateDay(id, 'open', event.target.value)} /></label><label className="admin-time-field"><span>Fechamento</span><input type="text" inputMode="numeric" placeholder="18:00 ou 24:00" value={week[id]?.close || ''} disabled={week[id]?.closed} onChange={(event) => updateDay(id, 'close', event.target.value)} /></label></div>)}
      </div></section>
      {message && <div className={saveMutation.isError ? 'booking-feedback error' : 'booking-feedback'} role={saveMutation.isError ? 'alert' : 'status'}>{message}</div>}
      <div className="admin-form-actions"><span>As regras são verificadas novamente pelo banco ao confirmar cada reserva.</span><button className="button button-gold" type="submit" disabled={saveMutation.isPending}>{saveMutation.isPending ? 'Salvando…' : <><Save size={15} /> Salvar configurações</>}</button></div>
    </form>
  </div>;
}
