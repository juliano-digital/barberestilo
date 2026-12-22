import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Save } from 'lucide-react';
import { loadAdminSiteSections, saveAdminSiteSection } from '../../lib/admin';
import { removeRequestedSiteCopy, type SiteSection } from '../../lib/site-content';
import AdminImageField from '../../components/admin/AdminImageField';

const pageNames: Record<string, string> = {
  layout: 'Marca e rodapé', home: 'Página inicial', services: 'Serviços', professionals: 'Profissionais',
  about: 'Sobre', contact: 'Contato', booking: 'Agendamento', legal: 'Privacidade e termos',
};
const pageRoutes: Record<string, string> = {
  layout: '/', home: '/', services: '/servicos', professionals: '/profissionais', about: '/sobre',
  contact: '/contato', booking: '/agendar', legal: '/privacidade',
};

type EditableField = keyof SiteSection;
const fieldsBySection: Record<string, readonly EditableField[]> = {
  'layout.header': ['eyebrow', 'subtitle', 'cta_label', 'cta_url'],
  'layout.footer': ['body'],
  'home.hero': ['eyebrow', 'title', 'highlight', 'subtitle', 'cta_label', 'cta_url', 'secondary_cta_label', 'secondary_cta_url', 'meta_title', 'meta_description'],
  'home.intro': ['eyebrow', 'title', 'highlight', 'body', 'secondary_title', 'secondary_body', 'cta_label', 'cta_url'],
  'home.services': ['eyebrow', 'title', 'highlight', 'cta_label', 'cta_url'],
  'home.experience': ['eyebrow', 'title', 'highlight', 'subtitle', 'image_url', 'image_alt', 'cta_label', 'cta_url'],
  'home.team': ['eyebrow', 'title', 'highlight', 'subtitle', 'cta_label', 'cta_url'],
  'home.cta': ['eyebrow', 'title', 'highlight', 'cta_label', 'cta_url'],
  'services.hero': ['eyebrow', 'title', 'highlight', 'subtitle', 'image_url', 'image_alt', 'cta_label', 'cta_url', 'meta_title', 'meta_description'],
  'services.list': ['eyebrow', 'title', 'highlight'],
  'professionals.hero': ['eyebrow', 'title', 'highlight', 'subtitle', 'image_url', 'image_alt', 'cta_label', 'cta_url', 'meta_title', 'meta_description'],
  'professionals.list': ['eyebrow', 'title', 'highlight'],
  'about.hero': ['eyebrow', 'title', 'highlight', 'subtitle', 'image_url', 'image_alt', 'cta_label', 'cta_url', 'meta_title', 'meta_description'],
  'about.story': ['eyebrow', 'title', 'highlight', 'subtitle', 'secondary_title', 'secondary_body', 'tertiary_title', 'tertiary_body', 'image_url', 'image_alt'],
  'about.note': ['eyebrow', 'title', 'highlight', 'subtitle', 'cta_label', 'cta_url'],
  'contact.hero': ['eyebrow', 'title', 'highlight', 'subtitle', 'image_url', 'image_alt', 'meta_title', 'meta_description'],
  'contact.intro': ['eyebrow', 'title', 'subtitle'],
  'contact.hours': ['subtitle'],
  'booking.hero': ['eyebrow', 'title', 'highlight', 'subtitle', 'meta_title', 'meta_description'],
  'privacy.hero': ['eyebrow', 'title', 'highlight', 'subtitle', 'meta_title', 'meta_description'],
  'privacy.data': ['title', 'body'],
  'privacy.access': ['title', 'body'],
  'privacy.pending': ['title', 'body'],
  'terms.hero': ['eyebrow', 'title', 'highlight', 'subtitle', 'meta_title', 'meta_description'],
  'terms.booking': ['title', 'body'],
  'terms.rules': ['title', 'body'],
  'terms.business': ['title', 'body'],
};

export default function AdminContentPanel() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['admin-site-sections'], queryFn: loadAdminSiteSections, retry: false });
  const [selectedKey, setSelectedKey] = useState('');
  const [draft, setDraft] = useState<SiteSection | null>(null);
  const [message, setMessage] = useState('');
  const sections = useMemo(() => (query.data || []).map(removeRequestedSiteCopy), [query.data]);
  const pages = useMemo(() => [...new Set(sections.map((item) => item.page_key))], [sections]);
  const selected = sections.find((item) => item.section_key === selectedKey) || sections[0];
  const showField = (field: EditableField) => (fieldsBySection[draft?.section_key || ''] || []).includes(field);

  useEffect(() => {
    if (!selectedKey && sections[0]) setSelectedKey(sections[0].section_key);
  }, [selectedKey, sections]);
  useEffect(() => {
    if (selected) setDraft({ ...selected });
  }, [selected]);

  const saveMutation = useMutation({
    mutationFn: saveAdminSiteSection,
    onSuccess: async () => {
      setMessage(draft?.is_published ? 'Seção salva e publicada no site.' : 'Seção salva como oculta; publique-a para exibir no site.');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-site-sections'] }),
        queryClient.invalidateQueries({ queryKey: ['site-content-public'] }),
      ]);
    },
    onError: (error: unknown) => setMessage(error instanceof Error ? error.message : 'Não foi possível salvar esta seção.'),
  });

  function update<K extends keyof SiteSection>(key: K, value: SiteSection[K]) {
    setDraft((current) => current ? { ...current, [key]: value } : current);
    setMessage('');
  }

  if (query.isPending) return <div className="booking-state compact" role="status"><span className="spinner" /> Carregando conteúdo do site…</div>;
  if (query.isError) return <div className="admin-inline-error" role="alert"><strong>CMS ainda não está disponível.</strong><p>Execute a migration SQL `202612200001_admin_cms_and_catalog.sql` no SQL Editor do Supabase e recarregue esta tela. A migration não é aplicada automaticamente.</p></div>;
  if (!sections.length || !draft) return <div className="admin-empty"><h3>Nenhuma seção cadastrada</h3><p>As seções iniciais são incluídas pela migration do CMS.</p></div>;

  return <div className="admin-panel">
    <div className="admin-panel-intro"><div><p className="eyebrow dark-eyebrow">CMS · CONTEÚDO PERSISTIDO</p><h2>Edite os textos do site.</h2></div><a className="admin-preview-link" href={pageRoutes[draft.page_key] || '/'} target="_blank" rel="noreferrer">Visualizar página <ExternalLink size={14} /></a></div>
    <div className="admin-content-layout">
      <aside className="admin-section-list" aria-label="Seções do site">
        {pages.map((page) => <div className="admin-section-group" key={page}><h3>{pageNames[page] || page}</h3>{sections.filter((item) => item.page_key === page).map((item) => <button type="button" key={item.section_key} className={item.section_key === draft.section_key ? 'active' : ''} onClick={() => { setSelectedKey(item.section_key); setMessage(''); }}><span>{item.label}</span><i className={item.is_published ? 'published' : ''}>{item.is_published ? 'No site' : 'Oculta'}</i></button>)}</div>)}
      </aside>
      <form className="admin-content-form" onSubmit={(event) => { event.preventDefault(); void saveMutation.mutateAsync(draft); }}>
        <div className="admin-content-form-heading"><div><p className="eyebrow dark-eyebrow">{pageNames[draft.page_key] || draft.page_key}</p><h3>{draft.label}</h3><small>Chave do bloco: {draft.section_key}</small></div><label className="admin-publish-toggle"><input type="checkbox" checked={draft.is_published} onChange={(event) => update('is_published', event.target.checked)} /><span>Exibir no site</span></label></div>
        {draft.section_key === 'layout.header' && <p className="admin-field-hint">O nome e a logo da marca são alterados na aba Configurações.</p>}
        {draft.section_key === 'home.hero' && <p className="admin-field-hint">As três imagens do carrossel inicial estão definidas nos arquivos do site e não podem ser alteradas por este painel.</p>}
        <div className="admin-form-grid">
          <label className="field-new field-full"><span>Nome da seção no painel</span><input value={draft.label} maxLength={100} onChange={(event) => update('label', event.target.value)} required /></label>
          {showField('eyebrow') && <label className="field-new field-full"><span>Texto pequeno / chamada</span><input value={draft.eyebrow} maxLength={160} onChange={(event) => update('eyebrow', event.target.value)} /></label>}
          {showField('title') && <label className="field-new"><span>Título principal</span><textarea rows={2} value={draft.title} maxLength={180} onChange={(event) => update('title', event.target.value)} /></label>}
          {showField('highlight') && <label className="field-new"><span>Trecho destacado</span><textarea rows={2} value={draft.highlight} maxLength={180} onChange={(event) => update('highlight', event.target.value)} /></label>}
          {showField('subtitle') && <label className="field-new field-full"><span>Subtítulo</span><textarea rows={2} value={draft.subtitle} maxLength={240} onChange={(event) => update('subtitle', event.target.value)} /></label>}
          {showField('body') && <label className="field-new field-full"><span>Texto / descrição</span><textarea rows={4} value={draft.body} maxLength={5000} onChange={(event) => update('body', event.target.value)} /></label>}
          {showField('secondary_title') && <label className="field-new"><span>Título secundário</span><textarea rows={2} value={draft.secondary_title} maxLength={180} onChange={(event) => update('secondary_title', event.target.value)} /></label>}
          {showField('secondary_body') && <label className="field-new"><span>Texto secundário</span><textarea rows={2} value={draft.secondary_body} maxLength={3000} onChange={(event) => update('secondary_body', event.target.value)} /></label>}
          {showField('tertiary_title') && <label className="field-new"><span>Terceiro título / destaque</span><textarea rows={2} value={draft.tertiary_title} maxLength={180} onChange={(event) => update('tertiary_title', event.target.value)} /></label>}
          {showField('tertiary_body') && <label className="field-new"><span>Terceiro texto</span><textarea rows={2} value={draft.tertiary_body} maxLength={3000} onChange={(event) => update('tertiary_body', event.target.value)} /></label>}
          {showField('image_url') && <div className="field-full"><AdminImageField label="Imagem desta seção" value={draft.image_url || ''} onChange={(value) => update('image_url', value)} folder="content" altText={draft.image_alt} /></div>}
          {showField('image_alt') && <label className="field-new field-full"><span>Texto alternativo da imagem</span><input value={draft.image_alt} maxLength={240} onChange={(event) => update('image_alt', event.target.value)} /></label>}
          {showField('cta_label') && <label className="field-new"><span>Texto do botão</span><input value={draft.cta_label} maxLength={80} onChange={(event) => update('cta_label', event.target.value)} /></label>}
          {showField('cta_url') && <label className="field-new"><span>Destino do botão</span><input value={draft.cta_url} maxLength={500} onChange={(event) => update('cta_url', event.target.value)} placeholder="/agendar ou https://…" /></label>}
          {showField('secondary_cta_label') && <label className="field-new"><span>Texto do botão secundário</span><input value={draft.secondary_cta_label} maxLength={80} onChange={(event) => update('secondary_cta_label', event.target.value)} /></label>}
          {showField('secondary_cta_url') && <label className="field-new"><span>Destino do botão secundário</span><input value={draft.secondary_cta_url} maxLength={500} onChange={(event) => update('secondary_cta_url', event.target.value)} placeholder="/servicos ou https://…" /></label>}
          {showField('meta_title') && <label className="field-new"><span>Título SEO</span><input value={draft.meta_title} maxLength={70} onChange={(event) => update('meta_title', event.target.value)} /></label>}
          {showField('meta_description') && <label className="field-new"><span>Descrição SEO</span><textarea rows={2} value={draft.meta_description} maxLength={180} onChange={(event) => update('meta_description', event.target.value)} /></label>}
        </div>
        {message && <div className={saveMutation.isError ? 'booking-feedback error' : 'booking-feedback'} role={saveMutation.isError ? 'alert' : 'status'}>{message}</div>}
        <div className="admin-form-actions"><span>As mudanças ficam públicas quando “Exibir no site” estiver marcado.</span><button className="button button-gold" type="submit" disabled={saveMutation.isPending}>{saveMutation.isPending ? 'Salvando…' : <><Save size={15} /> Salvar seção</>}</button></div>
      </form>
    </div>
  </div>;
}
