import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { facebookProfileUrl, googleMapsUrl, instagramUrl, phoneUrl, whatsappDestinationUrl } from '../../lib/business';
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
function clean(value: string | null | undefined): string | null {
  return value?.trim() || null;
}

export default function AdminContactPanel() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['admin-settings'], queryFn: loadAdminSettings, retry: false });
  const [form, setForm] = useState<AdminContactPayload | null>(null);
  const [week, setWeek] = useState<Record<number, DayDraft>>(initialDays());
  const [contactMessage, setContactMessage] = useState('');
  const [hoursMessage, setHoursMessage] = useState('');
  useEffect(() => {
    if (!query.data) return;
    const settings = query.data.settings;
    setForm({
      phone: settings.phone,
      street: settings.street ?? settings.address,
      neighborhood: settings.neighborhood,
      city: settings.city,
      whatsapp_name: settings.whatsapp_name,
      whatsapp_url: settings.whatsapp_url,
      instagram_name: settings.instagram_name,
      instagram_url: settings.instagram_url,
      facebook_name: settings.facebook_name,
      facebook_url: settings.facebook_url,
      google_maps_url: settings.google_maps_url,
    });
    setWeek(initialDays(query.data.hours));
  }, [query.data]);

  const contactMutation = useMutation({
    mutationFn: saveAdminContactSettings,
    onSuccess: async () => {
      setContactMessage('Contato salvo. Os cartões públicos foram atualizados.');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['business-settings'] }),
        queryClient.invalidateQueries({ queryKey: ['catalog'] }),
      ]);
    },
    onError: (error: unknown) => setContactMessage(error instanceof Error ? error.message : 'Não foi possível salvar os dados de contato.'),
  });
  const hoursMutation = useMutation({
    mutationFn: saveAdminBusinessHours,
    onSuccess: async () => {
      setHoursMessage('Expediente salvo e atualizado no site.');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['business-settings'] }),
        queryClient.invalidateQueries({ queryKey: ['catalog'] }),
      ]);
    },
    onError: (error: unknown) => setHoursMessage(error instanceof Error ? error.message : 'Não foi possível salvar o expediente.'),
  });

  function update<K extends keyof AdminContactPayload>(key: K, value: AdminContactPayload[K]) {
    setForm((current) => current ? { ...current, [key]: value } : current);
    setContactMessage('');
  }
  function updateDay(id: number, key: keyof DayDraft, value: string | boolean) {
    setWeek((current) => ({ ...current, [id]: { ...current[id], [key]: value } }));
    setHoursMessage('');
  }
  function submitContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form) return;
    if (clean(form.phone) && !phoneUrl(form.phone || '')) { setContactMessage('Informe um telefone com DDD ou código internacional válido.'); return; }
    const contactLinks = [
      { name: clean(form.whatsapp_name), url: clean(form.whatsapp_url), label: 'WhatsApp' },
      { name: clean(form.instagram_name), url: clean(form.instagram_url), label: 'Instagram' },
      { name: clean(form.facebook_name), url: clean(form.facebook_url), label: 'Facebook' },
    ];
    const incompleteContact = contactLinks.find(({ name, url }) => Boolean(name) !== Boolean(url));
    if (incompleteContact) { setContactMessage(`Preencha o nome e o link do ${incompleteContact.label}, ou deixe os dois campos vazios.`); return; }
    if (clean(form.whatsapp_url) && !whatsappDestinationUrl(form.whatsapp_url || '')) { setContactMessage('Informe um link válido do WhatsApp (wa.me ou api.whatsapp.com).'); return; }
    if (clean(form.instagram_url) && !instagramUrl(form.instagram_url || '')) { setContactMessage('Informe um @usuário ou link válido do Instagram.'); return; }
    if (clean(form.facebook_url) && !facebookProfileUrl(form.facebook_url || '')) { setContactMessage('Informe um usuário ou link válido do Facebook.'); return; }
    if (clean(form.google_maps_url) && !googleMapsUrl(form.google_maps_url || '')) { setContactMessage('Informe um link válido do Google Maps.'); return; }
    if ([form.whatsapp_name, form.instagram_name, form.facebook_name].some((value) => (value?.trim().length || 0) > 120)) { setContactMessage('Cada nome exibido pode ter até 120 caracteres.'); return; }
    if ((form.street?.length || 0) > 240 || (form.neighborhood?.length || 0) > 120 || (form.city?.length || 0) > 100) { setContactMessage('Confira os limites de tamanho de rua (240), bairro (120) e cidade (100) caracteres.'); return; }
    void contactMutation.mutateAsync({
      phone: clean(form.phone),
      street: clean(form.street),
      neighborhood: clean(form.neighborhood),
      city: clean(form.city),
      whatsapp_name: clean(form.whatsapp_name),
      whatsapp_url: clean(form.whatsapp_url) ? whatsappDestinationUrl(form.whatsapp_url || '') : null,
      instagram_name: clean(form.instagram_name),
      instagram_url: clean(form.instagram_url) ? instagramUrl(form.instagram_url || '') : null,
      facebook_name: clean(form.facebook_name),
      facebook_url: clean(form.facebook_url) ? facebookProfileUrl(form.facebook_url || '') : null,
      google_maps_url: clean(form.google_maps_url) ? googleMapsUrl(form.google_maps_url || '') : null,
    });
  }
  function submitHours(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const hours: BusinessHour[] = [];
    for (const { id, name } of days) {
      const day = week[id];
      if (day.closed) { hours.push({ iso_weekday: id, is_closed: true, open_minute: null, close_minute: null }); continue; }
      const open = parseMinuteInput(day.open);
      const close = parseMinuteInput(day.close);
      if (open === null || close === null || open >= close || open > 1439) { setHoursMessage(`Informe horários válidos para ${name}. Use HH:MM; o fechamento pode ser 24:00.`); return; }
      hours.push({ iso_weekday: id, is_closed: false, open_minute: open, close_minute: close });
    }
    void hoursMutation.mutateAsync(hours);
  }

  if (query.isError) return <section className="admin-inline-error" role="alert"><strong>Dados de contato indisponíveis.</strong><p>Confirme se as migrations de configurações e do CMS foram executadas no Supabase.</p></section>;
  if (query.isPending || !form) return <section className="booking-state compact" role="status"><span className="spinner" /> Carregando contato e expediente…</section>;

  return <section className="admin-contact-card">
    <div className="admin-contact-heading"><div><p className="eyebrow dark-eyebrow">PÁGINA CONTATO · DADOS REAIS DO NEGÓCIO</p><h4>Canais, endereço e horários</h4><p>Contato e expediente têm salvamentos independentes; os dados do contato alimentam os cartões públicos.</p></div></div>
    <form className="admin-settings-form" onSubmit={submitContact}>
      <section className="admin-settings-section"><h5>Informações de contato</h5><div className="admin-form-grid">
        <label className="field-new"><span>Telefone para ligação</span><input type="tel" value={form.phone || ''} maxLength={24} placeholder="(51) 99999-9999" onChange={(event) => update('phone', event.target.value)} /></label>
        <label className="field-new"><span>Nome exibido no WhatsApp</span><input type="text" value={form.whatsapp_name || ''} maxLength={120} placeholder="Nome ou identificação do WhatsApp" onChange={(event) => update('whatsapp_name', event.target.value)} /></label>
        <label className="field-new field-full"><span>Link para abrir o WhatsApp</span><input type="url" value={form.whatsapp_url || ''} maxLength={500} placeholder="https://wa.me/5511999999999" onChange={(event) => update('whatsapp_url', event.target.value)} /></label>
        <label className="field-new"><span>Nome exibido no Instagram</span><input type="text" value={form.instagram_name || ''} maxLength={120} placeholder="@perfil ou nome da página" onChange={(event) => update('instagram_name', event.target.value)} /></label>
        <label className="field-new"><span>Link para abrir o Instagram</span><input type="url" value={form.instagram_url || ''} maxLength={500} placeholder="https://instagram.com/perfil" onChange={(event) => update('instagram_url', event.target.value)} /></label>
        <label className="field-new"><span>Nome exibido no Facebook</span><input type="text" value={form.facebook_name || ''} maxLength={120} placeholder="Nome da página do Facebook" onChange={(event) => update('facebook_name', event.target.value)} /></label>
        <label className="field-new"><span>Link para abrir o Facebook</span><input type="url" value={form.facebook_url || ''} maxLength={500} placeholder="https://facebook.com/pagina" onChange={(event) => update('facebook_url', event.target.value)} /></label>
        <label className="field-new"><span>Rua e número</span><input value={form.street || ''} maxLength={240} placeholder="Rua e número" onChange={(event) => update('street', event.target.value)} /></label>
        <label className="field-new"><span>Bairro</span><input value={form.neighborhood || ''} maxLength={120} onChange={(event) => update('neighborhood', event.target.value)} /></label>
        <label className="field-new"><span>Cidade</span><input value={form.city || ''} maxLength={100} onChange={(event) => update('city', event.target.value)} /></label>
        <label className="field-new field-full"><span>Link do Google Maps</span><input type="url" value={form.google_maps_url || ''} maxLength={500} placeholder="https://maps.app.goo.gl/..." onChange={(event) => update('google_maps_url', event.target.value)} /></label>
      </div></section>
      {contactMessage && <div className={contactMutation.isError ? 'booking-feedback error' : 'booking-feedback'} role={contactMutation.isError ? 'alert' : 'status'}>{contactMessage}</div>}
      <div className="admin-form-actions"><span>Campos vazios permanecem sem informação pública.</span><button className="button button-gold" type="submit" disabled={contactMutation.isPending}>{contactMutation.isPending ? 'Salvando…' : <><Save size={15} /> Salvar contato</>}</button></div>
    </form>
    <form className="admin-settings-form" onSubmit={submitHours}>
      <section className="admin-settings-section"><h5>Expediente semanal</h5><p>O horário aparece na página Contato e determina quando cada profissional pode receber reservas.</p><div className="admin-hours-table">
        {days.map(({ id, name }) => <div className="admin-hours-row" key={id}><strong>{name}</strong><label><input type="checkbox" checked={week[id]?.closed ?? true} onChange={(event) => updateDay(id, 'closed', event.target.checked)} /> Fechado</label><label className="admin-time-field"><span>Abertura</span><input type="text" inputMode="numeric" placeholder="09:00" value={week[id]?.open || ''} disabled={week[id]?.closed} onChange={(event) => updateDay(id, 'open', event.target.value)} /></label><label className="admin-time-field"><span>Fechamento</span><input type="text" inputMode="numeric" placeholder="18:00 ou 24:00" value={week[id]?.close || ''} disabled={week[id]?.closed} onChange={(event) => updateDay(id, 'close', event.target.value)} /></label></div>)}
      </div></section>
      {hoursMessage && <div className={hoursMutation.isError ? 'booking-feedback error' : 'booking-feedback'} role={hoursMutation.isError ? 'alert' : 'status'}>{hoursMessage}</div>}
      <div className="admin-form-actions"><span>Altere apenas os horários confirmados do estabelecimento.</span><button className="button button-gold" type="submit" disabled={hoursMutation.isPending}>{hoursMutation.isPending ? 'Salvando…' : <><Save size={15} /> Salvar expediente</>}</button></div>
    </form>
  </section>;
}
