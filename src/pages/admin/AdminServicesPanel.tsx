import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, Plus, Save } from 'lucide-react';
import { listAdminServices, parseLineList, saveAdminService, slugify, type AdminService } from '../../lib/admin';
import AdminImageField from '../../components/admin/AdminImageField';

type ServiceForm = {
  id: string; name: string; description: string; category: string; duration: string;
  price: string; benefits: string; imageUrl: string; sortOrder: string; active: boolean;
};
const emptyForm: ServiceForm = { id: '', name: '', description: '', category: '', duration: '', price: '', benefits: '', imageUrl: '', sortOrder: '0', active: true };
function fromService(item: AdminService): ServiceForm {
  return { id: item.id, name: item.name, description: item.description, category: item.category || '', duration: String(item.duration_minutes), price: (item.price_cents / 100).toFixed(2), benefits: (item.benefits || []).join('\n'), imageUrl: item.image_url || '', sortOrder: String(item.sort_order || 0), active: item.active };
}

export default function AdminServicesPanel() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['admin-services'], queryFn: listAdminServices, retry: false });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ServiceForm>(emptyForm);
  const [message, setMessage] = useState('');
  const saveMutation = useMutation({
    mutationFn: saveAdminService,
    onSuccess: async () => {
      setMessage('Serviço salvo no Supabase.');
      await Promise.all([queryClient.invalidateQueries({ queryKey: ['admin-services'] }), queryClient.invalidateQueries({ queryKey: ['catalog'] })]);
      setEditingId(form.id || slugify(form.name));
    },
    onError: (error: unknown) => setMessage(error instanceof Error ? error.message : 'Não foi possível salvar o serviço.'),
  });
  const services = query.data || [];

  useEffect(() => {
    const service = services.find((item) => item.id === editingId);
    if (service) setForm(fromService(service));
  }, [editingId, services]);

  function update<K extends keyof ServiceForm>(key: K, value: ServiceForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setMessage('');
  }
  function startNew() {
    setEditingId(null);
    setForm(emptyForm);
    setMessage('');
  }
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const id = editingId || slugify(form.name);
    const price = Number(form.price.replace(',', '.'));
    const duration = Number(form.duration);
    if (!id) { setMessage('Informe um nome que possa virar o identificador do serviço.'); return; }
    if (form.name.trim().length < 2 || !form.description.trim()) { setMessage('Preencha nome e descrição do serviço.'); return; }
    if (!Number.isInteger(duration) || duration < 1 || duration > 1440) { setMessage('A duração precisa ser um número inteiro de minutos entre 1 e 1440.'); return; }
    if (!Number.isFinite(price) || price < 0 || price > 100000 || !/^\d+(?:[,.]\d{1,2})?$/.test(form.price.trim())) { setMessage('Informe um preço em reais válido, com até duas casas decimais.'); return; }
    void saveMutation.mutateAsync({
      id, name: form.name.trim(), description: form.description.trim(), category: form.category.trim(),
      duration_minutes: duration, price_cents: Math.round(price * 100), active: form.active,
      benefits: parseLineList(form.benefits), image_url: form.imageUrl.trim() || null,
      sort_order: Number.parseInt(form.sortOrder, 10) || 0,
    });
  }

  if (query.isPending) return <div className="booking-state compact" role="status"><span className="spinner" /> Carregando serviços…</div>;
  if (query.isError) return <div className="admin-inline-error" role="alert"><strong>Cadastro de serviços indisponível.</strong><p>Execute a migration `202612200001_admin_cms_and_catalog.sql` no Supabase e confira se a conta está autorizada como administradora.</p></div>;

  return <div className="admin-panel">
    <div className="admin-panel-intro"><div><p className="eyebrow dark-eyebrow">CATÁLOGO · SERVIÇOS</p><h2>Gerencie os atendimentos.</h2><p>Preço e duração vêm do cadastro; as reservas existentes mantêm seus próprios snapshots. Arquivar desativa sem apagar o histórico.</p></div><button className="button button-gold" type="button" onClick={startNew}><Plus size={15} /> Novo serviço</button></div>
    <div className="admin-management-layout">
      <div className="admin-record-list" aria-label="Serviços cadastrados">
        {services.length ? services.map((item) => <article className="admin-record-card" key={item.id}>
          <div><span className={`admin-record-status${item.active ? ' is-active' : ''}`}>{item.active ? 'Ativo no site e na agenda' : 'Arquivado'}</span><h3>{item.name}</h3><p>{item.category || 'Sem categoria'} · {item.duration_minutes} min · R$ {(item.price_cents / 100).toFixed(2).replace('.', ',')}</p><small>ID: {item.id}</small></div>
          <div className="admin-record-actions"><button type="button" onClick={() => { setEditingId(item.id); setMessage(''); }}>Editar</button><button type="button" onClick={() => void saveMutation.mutateAsync({ ...item, active: !item.active })} disabled={saveMutation.isPending}><Archive size={13} /> {item.active ? 'Arquivar' : 'Ativar'}</button></div>
        </article>) : <div className="admin-empty"><h3>Nenhum serviço cadastrado</h3><p>Cadastre preços e durações reais antes de liberar a agenda.</p></div>}
      </div>
      <form className="admin-edit-form" onSubmit={submit}>
        <div><p className="eyebrow dark-eyebrow">{editingId ? 'EDITAR SERVIÇO' : 'NOVO SERVIÇO'}</p><h3>{editingId ? form.name || 'Serviço' : 'Dados do atendimento'}</h3>{editingId && <small>ID preservado: {editingId}</small>}</div>
        <div className="admin-form-grid">
          <label className="field-new"><span>Nome</span><input value={form.name} maxLength={120} required onChange={(event) => update('name', event.target.value)} /></label>
          <label className="field-new"><span>Categoria</span><input value={form.category} maxLength={80} onChange={(event) => update('category', event.target.value)} /></label>
          <label className="field-new field-full"><span>Descrição</span><textarea rows={3} value={form.description} required onChange={(event) => update('description', event.target.value)} /></label>
          <label className="field-new"><span>Duração (minutos)</span><input type="number" min="1" max="1440" step="1" value={form.duration} required onChange={(event) => update('duration', event.target.value)} /></label>
          <label className="field-new"><span>Preço (R$)</span><input inputMode="decimal" placeholder="0,00" value={form.price} required onChange={(event) => update('price', event.target.value)} /></label>
          <label className="field-new field-full"><span>Benefícios (um por linha)</span><textarea rows={3} value={form.benefits} onChange={(event) => update('benefits', event.target.value)} /></label>
          <div className="field-full"><AdminImageField label="Imagem do serviço" value={form.imageUrl} onChange={(value) => update('imageUrl', value)} folder="services" /></div>
          <label className="field-new"><span>Ordem na lista</span><input type="number" value={form.sortOrder} onChange={(event) => update('sortOrder', event.target.value)} /></label>
          <label className="admin-publish-toggle"><input type="checkbox" checked={form.active} onChange={(event) => update('active', event.target.checked)} /><span>Ativo no site e agendamento</span></label>
        </div>
        {message && <div className={saveMutation.isError ? 'booking-feedback error' : 'booking-feedback'} role={saveMutation.isError ? 'alert' : 'status'}>{message}</div>}
        <div className="admin-form-actions"><span>Não exclua serviços associados a reservas; use arquivamento.</span><button className="button button-gold" type="submit" disabled={saveMutation.isPending}>{saveMutation.isPending ? 'Salvando…' : <><Save size={15} /> Salvar serviço</>}</button></div>
      </form>
    </div>
  </div>;
}
