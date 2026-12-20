import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, Plus, Save } from 'lucide-react';
import { listAdminBarbers, parseLineList, saveAdminBarber, slugify, type AdminBarber } from '../../lib/admin';
import AdminImageField from '../../components/admin/AdminImageField';

type BarberForm = { name: string; title: string; initials: string; bio: string; specialties: string; experience: string; photoUrl: string; sortOrder: string; active: boolean };
const emptyForm: BarberForm = { name: '', title: '', initials: '', bio: '', specialties: '', experience: '', photoUrl: '', sortOrder: '0', active: true };
function fromBarber(item: AdminBarber): BarberForm {
  return { name: item.name, title: item.title, initials: item.initials, bio: item.bio || '', specialties: (item.specialties || []).join('\n'), experience: item.experience_label || '', photoUrl: item.photo_url || '', sortOrder: String(item.sort_order || 0), active: item.active };
}
function initialsFor(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() || '').join('');
}

export default function AdminProfessionalsPanel() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['admin-professionals'], queryFn: listAdminBarbers, retry: false });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<BarberForm>(emptyForm);
  const [message, setMessage] = useState('');
  const barbers = query.data || [];
  const saveMutation = useMutation({
    mutationFn: saveAdminBarber,
    onSuccess: async () => {
      setMessage('Profissional salvo no Supabase.');
      await Promise.all([queryClient.invalidateQueries({ queryKey: ['admin-professionals'] }), queryClient.invalidateQueries({ queryKey: ['catalog'] })]);
    },
    onError: (error: unknown) => setMessage(error instanceof Error ? error.message : 'Não foi possível salvar o profissional.'),
  });

  useEffect(() => {
    const barber = barbers.find((item) => item.id === editingId);
    if (barber) setForm(fromBarber(barber));
  }, [editingId, barbers]);

  function update<K extends keyof BarberForm>(key: K, value: BarberForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setMessage('');
  }
  function startNew() { setEditingId(null); setForm(emptyForm); setMessage(''); }
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const id = editingId || slugify(form.name);
    const initials = form.initials.trim() || initialsFor(form.name);
    if (!id) { setMessage('Informe um nome que possa virar o identificador do profissional.'); return; }
    if (form.name.trim().length < 2 || form.title.trim().length < 2 || initials.length > 6) { setMessage('Preencha nome, título e iniciais (até seis caracteres).'); return; }
    void saveMutation.mutateAsync({
      id, name: form.name.trim(), title: form.title.trim(), initials,
      active: form.active, bio: form.bio.trim(), specialties: parseLineList(form.specialties),
      experience_label: form.experience.trim(), photo_url: form.photoUrl.trim() || null,
      sort_order: Number.parseInt(form.sortOrder, 10) || 0,
    }).then(() => setEditingId(id));
  }

  if (query.isPending) return <div className="booking-state compact" role="status"><span className="spinner" /> Carregando profissionais…</div>;
  if (query.isError) return <div className="admin-inline-error" role="alert"><strong>Cadastro de profissionais indisponível.</strong><p>Execute a migration `202612200001_admin_cms_and_catalog.sql` no Supabase e confira a autorização da conta.</p></div>;

  return <div className="admin-panel">
    <div className="admin-panel-intro"><div><p className="eyebrow dark-eyebrow">EQUIPE · PROFISSIONAIS</p><h2>Gerencie os perfis da equipe.</h2><p>Cadastre apenas informações e imagens confirmadas pelo estabelecimento. Profissionais podem ser arquivados, preservando o histórico de reservas.</p></div><button className="button button-gold" type="button" onClick={startNew}><Plus size={15} /> Novo profissional</button></div>
    <div className="admin-management-layout">
      <div className="admin-record-list" aria-label="Profissionais cadastrados">
        {barbers.length ? barbers.map((item) => <article className="admin-record-card" key={item.id}>
          <div><span className={`admin-record-status${item.active ? ' is-active' : ''}`}>{item.active ? 'Ativo na agenda' : 'Arquivado'}</span><h3>{item.name}</h3><p>{item.title}{item.experience_label ? ` · ${item.experience_label}` : ''}</p><small>ID: {item.id}</small></div>
          <div className="admin-record-actions"><button type="button" onClick={() => { setEditingId(item.id); setMessage(''); }}>Editar</button><button type="button" onClick={() => void saveMutation.mutateAsync({ ...item, active: !item.active })} disabled={saveMutation.isPending}><Archive size={13} /> {item.active ? 'Arquivar' : 'Ativar'}</button></div>
        </article>) : <div className="admin-empty"><h3>Nenhum profissional cadastrado</h3><p>Cadastre a equipe real antes de abrir os horários de atendimento.</p></div>}
      </div>
      <form className="admin-edit-form" onSubmit={submit}>
        <div><p className="eyebrow dark-eyebrow">{editingId ? 'EDITAR PROFISSIONAL' : 'NOVO PROFISSIONAL'}</p><h3>{editingId ? form.name || 'Profissional' : 'Dados do perfil'}</h3>{editingId && <small>ID preservado: {editingId}</small>}</div>
        <div className="admin-form-grid">
          <label className="field-new"><span>Nome</span><input value={form.name} maxLength={100} required onChange={(event) => update('name', event.target.value)} /></label>
          <label className="field-new"><span>Título / função</span><input value={form.title} maxLength={100} required onChange={(event) => update('title', event.target.value)} /></label>
          <label className="field-new"><span>Iniciais</span><input value={form.initials} maxLength={6} onChange={(event) => update('initials', event.target.value.toUpperCase())} placeholder={initialsFor(form.name)} /></label>
          <label className="field-new"><span>Experiência (opcional)</span><input value={form.experience} maxLength={100} onChange={(event) => update('experience', event.target.value)} placeholder="Informação confirmada pelo responsável" /></label>
          <label className="field-new field-full"><span>Apresentação / biografia</span><textarea rows={3} value={form.bio} maxLength={3000} onChange={(event) => update('bio', event.target.value)} /></label>
          <label className="field-new field-full"><span>Especialidades (uma por linha)</span><textarea rows={3} value={form.specialties} onChange={(event) => update('specialties', event.target.value)} /></label>
          <div className="field-full"><AdminImageField label="Foto do profissional" value={form.photoUrl} onChange={(value) => update('photoUrl', value)} folder="professionals" /></div>
          <label className="field-new"><span>Ordem na lista</span><input type="number" value={form.sortOrder} onChange={(event) => update('sortOrder', event.target.value)} /></label>
          <label className="admin-publish-toggle"><input type="checkbox" checked={form.active} onChange={(event) => update('active', event.target.checked)} /><span>Ativo no site e agendamento</span></label>
        </div>
        {message && <div className={saveMutation.isError ? 'booking-feedback error' : 'booking-feedback'} role={saveMutation.isError ? 'alert' : 'status'}>{message}</div>}
        <div className="admin-form-actions"><span>Use arquivamento para manter referências históricas.</span><button className="button button-gold" type="submit" disabled={saveMutation.isPending}>{saveMutation.isPending ? 'Salvando…' : <><Save size={15} /> Salvar profissional</>}</button></div>
      </form>
    </div>
  </div>;
}
