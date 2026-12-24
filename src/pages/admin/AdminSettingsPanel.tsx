import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import AdminImageField from '../../components/admin/AdminImageField';
import { loadAdminSettings, saveAdminSettings, type AdminSettings, type AdminSettingsPayload } from '../../lib/admin';

type SettingsDraft = Omit<AdminSettings, 'id'>;

export default function AdminSettingsPanel() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['admin-settings'], queryFn: loadAdminSettings, retry: false });
  const [form, setForm] = useState<SettingsDraft | null>(null);
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (!query.data) return;
    const { id: _id, ...settingsDraft } = query.data.settings;
    setForm(settingsDraft);
  }, [query.data]);

  const saveMutation = useMutation({
    mutationFn: saveAdminSettings,
    onSuccess: async () => {
      setMessage('Identidade e regras da agenda foram salvas.');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-settings'] }),
        queryClient.invalidateQueries({ queryKey: ['business-settings'] }),
        queryClient.invalidateQueries({ queryKey: ['catalog'] }),
      ]);
    },
    onError: (error: unknown) => setMessage(error instanceof Error ? error.message : 'Não foi possível salvar as configurações.'),
  });

  function update<K extends keyof SettingsDraft>(key: K, value: SettingsDraft[K]) {
    setForm((current) => current ? { ...current, [key]: value } : current);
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
    if (form.cancellation_deadline_minutes !== null && (!Number.isInteger(Number(form.cancellation_deadline_minutes)) || Number(form.cancellation_deadline_minutes) < 0 || Number(form.cancellation_deadline_minutes) > 525600)) { setMessage('Revise o prazo limite de cancelamento.'); return; }
    const payload: AdminSettingsPayload = {
      business_name: form.business_name.trim(), time_zone: form.time_zone.trim(),
      booking_interval_minutes: Number(form.booking_interval_minutes), booking_horizon_days: Number(form.booking_horizon_days),
      minimum_advance_minutes: Number(form.minimum_advance_minutes), buffer_minutes: Number(form.buffer_minutes),
      cancellation_policy: form.cancellation_policy?.trim() || null,
      cancellation_deadline_minutes: form.cancellation_deadline_minutes === null || form.cancellation_deadline_minutes === ('' as unknown as number) ? null : Number(form.cancellation_deadline_minutes),
      logo_url: form.logo_url?.trim() || null,
    };
    void saveMutation.mutateAsync(payload);
  }

  if (query.isError) return <div className="admin-inline-error" role="alert"><strong>Configurações indisponíveis.</strong><p>Execute as migrations de agenda e do CMS no SQL Editor do Supabase; depois, recarregue esta tela.</p></div>;
  if (query.isPending || !form) return <div className="booking-state compact" role="status"><span className="spinner" /> Carregando configurações…</div>;

  return <div className="admin-panel">
    <div className="admin-panel-intro"><div><p className="eyebrow dark-eyebrow">MARCA · REGRAS DA AGENDA</p><h2>Configurações gerais.</h2><p>Contatos e expediente ficam na área Contato, junto ao conteúdo da página pública.</p></div></div>
    <form className="admin-settings-form" onSubmit={submit}>
      <section className="admin-settings-section"><h3>Identidade do estabelecimento</h3><div className="admin-form-grid">
        <label className="field-new"><span>Nome do estabelecimento</span><input value={form.business_name} maxLength={80} required onChange={(event) => update('business_name', event.target.value)} /></label>
        <div className="field-full"><AdminImageField label="Logo do cabeçalho e rodapé" value={form.logo_url || ''} onChange={(value) => update('logo_url', value)} folder="brand" altText="Prévia do logo Barberestilo" /></div>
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
      {message && <div className={saveMutation.isError ? 'booking-feedback error' : 'booking-feedback'} role={saveMutation.isError ? 'alert' : 'status'}>{message}</div>}
      <div className="admin-form-actions"><button className="button button-gold" type="submit" disabled={saveMutation.isPending}>{saveMutation.isPending ? 'Salvando…' : <><Save size={15} /> Salvar configurações</>}</button></div>
    </form>
  </div>;
}
