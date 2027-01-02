import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, ExternalLink, Plus, Save, Trash2 } from 'lucide-react';
import { loadAdminSiteSections, saveAdminSiteSection } from '../../lib/admin';
import {
  DEFAULT_CONTACT_LABELS, DEFAULT_FOOTER_SETTINGS, DEFAULT_NAVIGATION_ITEMS, footerSettings,
  removeRequestedSiteCopy, type FooterColumn, type SiteDesign, type SiteNavigationItem, type SiteSection,
} from '../../lib/site-content';
import AdminImageField from '../../components/admin/AdminImageField';
import AdminContactPanel from './AdminContactPanel';

const navIcons = ['House', 'Scissors', 'UsersRound', 'Info', 'Phone', 'CalendarDays', 'MapPin', 'AtSign'];
const fontFamilies = [
  ['Inter, "Avenir Next", Avenir, Arial, sans-serif', 'Inter / Avenir'],
  ['Impact, "Arial Narrow", "Roboto Condensed", sans-serif', 'Impact / Condensada'],
  ['Arial, sans-serif', 'Arial'], ['Georgia, serif', 'Georgia'],
  ['Trebuchet MS, sans-serif', 'Trebuchet MS'], ['system-ui, sans-serif', 'Sistema'],
] as const;
const fontWeights = [300, 400, 500, 600, 700, 800, 900];

const groups = [
  { id: 'home', label: 'Início', route: '/', keys: ['home.hero', 'home.intro', 'home.services', 'home.experience', 'home.team', 'home.cta'] },
  { id: 'services', label: 'Serviços', route: '/servicos', keys: ['services.hero', 'services.list'] },
  { id: 'contact', label: 'Contato', route: '/contato', keys: ['contact.hero', 'contact.intro', 'contact.hours'] },
  { id: 'navbar', label: 'Navbar — desktop e mobile', route: '/', keys: ['layout.header', 'layout.navigation'] },
  { id: 'footer', label: 'Footer', route: '/', keys: ['layout.footer'] },
  { id: 'professionals', label: 'Profissionais', route: '/profissionais', keys: ['professionals.hero', 'professionals.list'] },
  { id: 'about', label: 'Sobre', route: '/sobre', keys: ['about.hero', 'about.story', 'about.note'] },
  { id: 'booking', label: 'Agendamento', route: '/agendar', keys: ['booking.hero'] },
  { id: 'legal', label: 'Privacidade e termos', route: '/privacidade', keys: ['privacy.hero', 'privacy.data', 'privacy.access', 'privacy.pending', 'terms.hero', 'terms.booking', 'terms.rules', 'terms.business'] },
] as const;

type EditableField = keyof SiteSection;
const fieldsBySection: Record<string, readonly EditableField[]> = {
  'layout.header': ['subtitle', 'cta_label', 'cta_url'],
  'layout.footer': ['body'],
  'home.hero': ['eyebrow', 'title', 'highlight', 'subtitle', 'cta_label', 'cta_url', 'secondary_cta_label', 'secondary_cta_url', 'meta_title', 'meta_description'],
  'home.intro': ['eyebrow', 'title', 'highlight', 'body', 'secondary_title', 'secondary_body', 'cta_label', 'cta_url'],
  'home.services': ['eyebrow', 'title', 'highlight', 'cta_label', 'cta_url'],
  'home.experience': ['eyebrow', 'title', 'highlight', 'subtitle', 'image_url', 'image_alt', 'cta_label', 'cta_url'],
  'home.team': ['eyebrow', 'title', 'highlight', 'subtitle', 'cta_label', 'cta_url'],
  'home.cta': ['eyebrow', 'title', 'highlight', 'cta_label', 'cta_url'],
  'services.hero': ['eyebrow', 'title', 'highlight', 'subtitle', 'image_url', 'cta_label', 'cta_url', 'meta_title', 'meta_description'],
  'services.list': ['eyebrow', 'title', 'highlight'],
  'professionals.hero': ['eyebrow', 'title', 'highlight', 'subtitle', 'image_url', 'cta_label', 'cta_url', 'meta_title', 'meta_description'],
  'professionals.list': ['eyebrow', 'title', 'highlight'],
  'about.hero': ['eyebrow', 'title', 'highlight', 'subtitle', 'image_url', 'cta_label', 'cta_url', 'meta_title', 'meta_description'],
  'about.story': ['eyebrow', 'title', 'highlight', 'subtitle', 'secondary_title', 'secondary_body', 'tertiary_title', 'tertiary_body', 'image_url', 'image_alt'],
  'about.note': ['eyebrow', 'title', 'highlight', 'subtitle', 'cta_label', 'cta_url'],
  'contact.hero': ['label', 'eyebrow', 'title', 'highlight', 'subtitle', 'image_url', 'meta_title', 'meta_description'],
  'contact.intro': ['label', 'eyebrow', 'title', 'subtitle'],
  'contact.hours': ['label', 'subtitle'],
  'booking.hero': ['eyebrow', 'title', 'highlight', 'subtitle', 'meta_title', 'meta_description'],
  'privacy.hero': ['eyebrow', 'title', 'highlight', 'subtitle', 'meta_title', 'meta_description'],
  'privacy.data': ['title', 'body'], 'privacy.access': ['title', 'body'], 'privacy.pending': ['title', 'body'],
  'terms.hero': ['eyebrow', 'title', 'highlight', 'subtitle', 'meta_title', 'meta_description'],
  'terms.booking': ['title', 'body'], 'terms.rules': ['title', 'body'], 'terms.business': ['title', 'body'],
};

const fieldLabels: Partial<Record<EditableField, string>> = {
  label: 'Nome da seção no painel', eyebrow: 'Texto pequeno / chamada', title: 'Título principal', highlight: 'Trecho destacado', subtitle: 'Subtítulo', body: 'Texto / descrição',
  secondary_title: 'Título secundário', secondary_body: 'Texto secundário', tertiary_title: 'Terceiro título / destaque', tertiary_body: 'Terceiro texto',
  image_url: 'Imagem desta seção', image_alt: 'Texto alternativo da imagem', cta_label: 'Texto do botão', cta_url: 'Destino do botão',
  secondary_cta_label: 'Texto do botão secundário', secondary_cta_url: 'Destino do botão secundário', meta_title: 'Título SEO', meta_description: 'Descrição SEO',
};
const maxLengths: Partial<Record<EditableField, number>> = { label: 100, eyebrow: 160, title: 180, highlight: 180, subtitle: 240, body: 5000, secondary_title: 180, secondary_body: 3000, tertiary_title: 180, tertiary_body: 3000, image_alt: 240, cta_label: 80, cta_url: 500, secondary_cta_label: 80, secondary_cta_url: 500, meta_title: 70, meta_description: 180 };

function readRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
function readNavigationItems(section: SiteSection): SiteNavigationItem[] {
  const items = section.settings.items;
  if (!Array.isArray(items)) return DEFAULT_NAVIGATION_ITEMS.map((item) => ({ ...item }));
  return items.filter((value): value is Record<string, unknown> => typeof value === 'object' && value !== null).map((item, index) => ({
    id: typeof item.id === 'string' ? item.id : `link-${index}`,
    desktopLabel: typeof item.desktopLabel === 'string' ? item.desktopLabel : '',
    mobileLabel: typeof item.mobileLabel === 'string' ? item.mobileLabel : '',
    href: typeof item.href === 'string' ? item.href : '/',
    icon: typeof item.icon === 'string' ? item.icon : 'House',
    showDesktop: item.showDesktop !== false, showMobile: item.showMobile !== false,
    sortOrder: Number.isFinite(Number(item.sortOrder)) ? Number(item.sortOrder) : (index + 1) * 10,
  })).sort((a, b) => a.sortOrder - b.sortOrder);
}

export default function AdminContentPanel() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['admin-site-sections'], queryFn: loadAdminSiteSections, retry: false });
  const [selectedKey, setSelectedKey] = useState('');
  const [draft, setDraft] = useState<SiteSection | null>(null);
  const [message, setMessage] = useState('');
  const sections = useMemo(() => (query.data || []).map(removeRequestedSiteCopy), [query.data]);
  const selected = sections.find((item) => item.section_key === selectedKey) || sections[0];
  const activeGroup = groups.find((group) => (group.keys as readonly string[]).includes(draft?.section_key || ''));
  const showField = (field: EditableField) => (fieldsBySection[draft?.section_key || ''] || []).includes(field);

  useEffect(() => {
    if (!selectedKey && sections[0]) setSelectedKey(sections[0].section_key);
  }, [selectedKey, sections]);
  useEffect(() => {
    if (selected) setDraft({ ...selected, settings: selected.settings || {}, design: selected.design || {} });
  }, [selected]);

  const saveMutation = useMutation({
    mutationFn: saveAdminSiteSection,
    onSuccess: async () => {
      setMessage('Alterações salvas e refletidas no site.');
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
  function updateSettings(key: string, value: unknown) {
    setDraft((current) => current ? { ...current, settings: { ...current.settings, [key]: value } } : current);
    setMessage('');
  }
  function updateDesign(value: SiteDesign, variant?: 'desktop' | 'mobile') {
    setDraft((current) => current ? { ...current, design: variant ? { ...current.design, [variant]: value } : value } : current);
    setMessage('');
  }
  function updateNavigation(index: number, key: keyof SiteNavigationItem, value: string | boolean | number) {
    if (!draft) return;
    const items = readNavigationItems(draft).map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value } : item);
    updateSettings('items', items);
  }
  function updateFooterColumn(index: number, nextColumn: FooterColumn) {
    if (!draft) return;
    const current = footerSettings(draft);
    updateSettings('columns', current.columns.map((column, columnIndex) => columnIndex === index ? nextColumn : column));
  }
  function updateFooterSetting(key: keyof ReturnType<typeof footerSettings>, value: unknown) {
    if (!draft) return;
    const current = footerSettings(draft);
    updateSettings(key, value);
    if (key === 'columns') return;
    // Keep the other saved footer keys untouched; the UI only writes the chosen field.
    void current;
  }

  if (query.isPending) return <div className="booking-state compact" role="status"><span className="spinner" /> Carregando conteúdo do site…</div>;
  if (query.isError) return <div className="admin-inline-error" role="alert"><strong>CMS ainda não está disponível.</strong><p>Execute a migration mais recente do CMS no SQL Editor do Supabase e recarregue esta tela. O SQL está no repositório e não é aplicado automaticamente.</p></div>;
  if (!sections.length || !draft) return <div className="admin-empty"><h3>Nenhuma seção cadastrada</h3><p>As seções iniciais são incluídas pelas migrations do CMS.</p></div>;

  const navItems = draft.section_key === 'layout.navigation' ? readNavigationItems(draft) : [];
  const footer = draft.section_key === 'layout.footer' ? footerSettings(draft) : DEFAULT_FOOTER_SETTINGS;
  const contactLabels = (draft.section_key === 'contact.intro' ? { ...DEFAULT_CONTACT_LABELS, ...readRecord(draft.settings.labels) } : DEFAULT_CONTACT_LABELS) as Record<keyof typeof DEFAULT_CONTACT_LABELS, string>;
  const layoutSection = draft.section_key.startsWith('layout.');
  const hasVisibilitySwitch = !layoutSection;

  return <div className="admin-panel">
    <div className="admin-panel-intro"><div><p className="eyebrow dark-eyebrow">CMS · CONTEÚDO PERSISTIDO</p><h2>Edite o que aparece no site.</h2><p>Cada campo desta tela está ligado ao bloco indicado na página selecionada.</p></div><a className="admin-preview-link" href={activeGroup?.route || '/'} target="_blank" rel="noreferrer">Visualizar página <ExternalLink size={14} /></a></div>
    <div className="admin-content-layout">
      <aside className="admin-section-list" aria-label="Páginas e componentes do site">
        {groups.map((group) => {
          const groupSections = sections.filter((item) => (group.keys as readonly string[]).includes(item.section_key));
          if (!groupSections.length) return null;
          return <div className="admin-section-group" key={group.id}><h3>{group.label}</h3>{groupSections.map((item) => <button type="button" key={item.section_key} className={item.section_key === draft.section_key ? 'active' : ''} onClick={() => { setSelectedKey(item.section_key); setMessage(''); }}><span>{item.label}</span><i className={item.is_published ? 'published' : ''}>{item.section_key.startsWith('layout.') ? 'Componente global' : item.is_published ? 'No site' : 'Oculta'}</i></button>)}</div>;
        })}
      </aside>
      <form className="admin-content-form" onSubmit={(event) => { event.preventDefault(); void saveMutation.mutateAsync(draft); }}>
        <div className="admin-content-form-heading"><div><p className="eyebrow dark-eyebrow">{activeGroup?.label || draft.page_key}</p><h3>{draft.label}</h3><small>Este bloco alimenta: {draft.section_key}</small></div>{hasVisibilitySwitch && <label className="admin-publish-toggle"><input type="checkbox" checked={draft.is_published} onChange={(event) => update('is_published', event.target.checked)} /><span>Exibir no site</span></label>}</div>
        {draft.section_key === 'layout.header' && <p className="admin-field-hint">Nome da marca e logo estão em Configurações. Aqui você ajusta a faixa superior e o botão de agendamento.</p>}
        {activeGroup?.id === 'contact' && <p className="admin-field-hint">“Nome da seção no painel” altera o rótulo desta lista; os títulos exibidos na página pública ficam nos campos de conteúdo abaixo.</p>}
        <div className="admin-form-grid">
          {showField('label') && <label className="field-new"><span>{fieldLabels.label}</span><input value={draft.label} maxLength={maxLengths.label} onChange={(event) => update('label', event.target.value)} /></label>}
          {showField('eyebrow') && <label className="field-new field-full"><span>{fieldLabels.eyebrow}</span><input value={draft.eyebrow} maxLength={maxLengths.eyebrow} onChange={(event) => update('eyebrow', event.target.value)} /></label>}
          {showField('title') && <label className="field-new"><span>{fieldLabels.title}</span><textarea rows={2} value={draft.title} maxLength={maxLengths.title} onChange={(event) => update('title', event.target.value)} /></label>}
          {showField('highlight') && <label className="field-new"><span>{fieldLabels.highlight}</span><textarea rows={2} value={draft.highlight} maxLength={maxLengths.highlight} onChange={(event) => update('highlight', event.target.value)} /></label>}
          {showField('subtitle') && <label className="field-new field-full"><span>{fieldLabels.subtitle}</span><textarea rows={2} value={draft.subtitle} maxLength={maxLengths.subtitle} onChange={(event) => update('subtitle', event.target.value)} /></label>}
          {showField('body') && <label className="field-new field-full"><span>{draft.section_key === 'layout.footer' ? 'Texto abaixo do logo' : fieldLabels.body}</span><textarea rows={4} value={draft.body} maxLength={maxLengths.body} onChange={(event) => update('body', event.target.value)} /></label>}
          {showField('secondary_title') && <label className="field-new"><span>{fieldLabels.secondary_title}</span><textarea rows={2} value={draft.secondary_title} maxLength={maxLengths.secondary_title} onChange={(event) => update('secondary_title', event.target.value)} /></label>}
          {showField('secondary_body') && <label className="field-new"><span>{fieldLabels.secondary_body}</span><textarea rows={2} value={draft.secondary_body} maxLength={maxLengths.secondary_body} onChange={(event) => update('secondary_body', event.target.value)} /></label>}
          {showField('tertiary_title') && <label className="field-new"><span>{fieldLabels.tertiary_title}</span><textarea rows={2} value={draft.tertiary_title} maxLength={maxLengths.tertiary_title} onChange={(event) => update('tertiary_title', event.target.value)} /></label>}
          {showField('tertiary_body') && <label className="field-new"><span>{fieldLabels.tertiary_body}</span><textarea rows={2} value={draft.tertiary_body} maxLength={maxLengths.tertiary_body} onChange={(event) => update('tertiary_body', event.target.value)} /></label>}
          {showField('image_url') && <div className="field-full"><AdminImageField label={fieldLabels.image_url || 'Imagem'} value={draft.image_url || ''} onChange={(value) => update('image_url', value)} folder="content" altText={draft.image_alt} /></div>}
          {showField('image_alt') && <label className="field-new field-full"><span>{fieldLabels.image_alt}</span><input value={draft.image_alt} maxLength={maxLengths.image_alt} onChange={(event) => update('image_alt', event.target.value)} /></label>}
          {showField('cta_label') && <label className="field-new"><span>{fieldLabels.cta_label}</span><input value={draft.cta_label} maxLength={maxLengths.cta_label} onChange={(event) => update('cta_label', event.target.value)} /></label>}
          {showField('cta_url') && <label className="field-new"><span>{fieldLabels.cta_url}</span><input value={draft.cta_url} maxLength={maxLengths.cta_url} onChange={(event) => update('cta_url', event.target.value)} placeholder="/agendar ou https://…" /></label>}
          {showField('secondary_cta_label') && <label className="field-new"><span>{fieldLabels.secondary_cta_label}</span><input value={draft.secondary_cta_label} maxLength={maxLengths.secondary_cta_label} onChange={(event) => update('secondary_cta_label', event.target.value)} /></label>}
          {showField('secondary_cta_url') && <label className="field-new"><span>{fieldLabels.secondary_cta_url}</span><input value={draft.secondary_cta_url} maxLength={maxLengths.secondary_cta_url} onChange={(event) => update('secondary_cta_url', event.target.value)} placeholder="/servicos ou https://…" /></label>}
          {showField('meta_title') && <label className="field-new"><span>{fieldLabels.meta_title}</span><input value={draft.meta_title} maxLength={maxLengths.meta_title} onChange={(event) => update('meta_title', event.target.value)} /></label>}
          {showField('meta_description') && <label className="field-new"><span>{fieldLabels.meta_description}</span><textarea rows={2} value={draft.meta_description} maxLength={maxLengths.meta_description} onChange={(event) => update('meta_description', event.target.value)} /></label>}
        </div>

        {draft.section_key === 'layout.navigation' && <section className="admin-special-config"><h4>Itens da navegação</h4><p>Desktop e mobile têm rótulos, ordem e visibilidade independentes. Os links aceitam caminhos internos ou URLs HTTP/HTTPS.</p>{navItems.map((item, index) => <fieldset className="admin-config-item" key={item.id}><legend>Item {index + 1}</legend><div className="admin-form-grid"><label className="field-new"><span>Texto desktop</span><input value={item.desktopLabel} maxLength={60} onChange={(event) => updateNavigation(index, 'desktopLabel', event.target.value)} /></label><label className="field-new"><span>Texto mobile</span><input value={item.mobileLabel} maxLength={40} onChange={(event) => updateNavigation(index, 'mobileLabel', event.target.value)} /></label><label className="field-new"><span>Destino</span><input value={item.href} maxLength={500} onChange={(event) => updateNavigation(index, 'href', event.target.value)} placeholder="/contato" /></label><label className="field-new"><span>Ícone</span><select value={item.icon} onChange={(event) => updateNavigation(index, 'icon', event.target.value)}>{navIcons.map((icon) => <option key={icon} value={icon}>{icon}</option>)}</select></label><label className="admin-check-field"><input type="checkbox" checked={item.showDesktop} onChange={(event) => updateNavigation(index, 'showDesktop', event.target.checked)} /> Mostrar no desktop</label><label className="admin-check-field"><input type="checkbox" checked={item.showMobile} onChange={(event) => updateNavigation(index, 'showMobile', event.target.checked)} /> Mostrar no mobile</label><label className="field-new"><span>Posição (menor aparece primeiro)</span><input type="number" value={item.sortOrder} onChange={(event) => updateNavigation(index, 'sortOrder', Number(event.target.value))} /></label><div className="admin-config-item-actions"><button type="button" aria-label="Mover item para cima" disabled={index === 0} onClick={() => { const reordered = [...navItems]; [reordered[index - 1], reordered[index]] = [reordered[index], reordered[index - 1]]; updateSettings('items', reordered.map((entry, order) => ({ ...entry, sortOrder: (order + 1) * 10 }))); }}><ArrowUp size={14} /></button><button type="button" aria-label="Mover item para baixo" disabled={index === navItems.length - 1} onClick={() => { const reordered = [...navItems]; [reordered[index + 1], reordered[index]] = [reordered[index], reordered[index + 1]]; updateSettings('items', reordered.map((entry, order) => ({ ...entry, sortOrder: (order + 1) * 10 }))); }}><ArrowDown size={14} /></button><button type="button" aria-label="Remover item" onClick={() => updateSettings('items', navItems.filter((_, itemIndex) => itemIndex !== index))}><Trash2 size={14} /> Remover</button></div></div></fieldset>)}<button className="admin-secondary-button" type="button" onClick={() => updateSettings('items', [...navItems, { id: `item-${Date.now()}`, desktopLabel: 'Novo link', mobileLabel: 'Novo', href: '/', icon: 'House', showDesktop: true, showMobile: true, sortOrder: (navItems.length + 1) * 10 }])}><Plus size={15} /> Adicionar link</button></section>}

        {draft.section_key === 'layout.footer' && <section className="admin-special-config"><h4>Colunas e links do footer</h4><p>Altere títulos, rótulos e destinos. Os contatos exibidos na última coluna vêm da área Contato.</p>{footer.columns.map((column, columnIndex) => <fieldset className="admin-config-item" key={column.id}><legend>Coluna {columnIndex + 1}</legend><div className="admin-form-grid"><label className="field-new field-full"><span>Título da coluna</span><input value={column.heading} maxLength={80} onChange={(event) => updateFooterColumn(columnIndex, { ...column, heading: event.target.value })} /></label>{column.links.map((link, linkIndex) => <div className="admin-link-row field-full" key={`${column.id}-${linkIndex}`}><label className="field-new"><span>Rótulo do link</span><input value={link.label} maxLength={80} onChange={(event) => updateFooterColumn(columnIndex, { ...column, links: column.links.map((entry, entryIndex) => entryIndex === linkIndex ? { ...entry, label: event.target.value } : entry) })} /></label><label className="field-new"><span>Destino</span><input value={link.href} maxLength={500} onChange={(event) => updateFooterColumn(columnIndex, { ...column, links: column.links.map((entry, entryIndex) => entryIndex === linkIndex ? { ...entry, href: event.target.value } : entry) })} /></label><button type="button" aria-label="Remover link do rodapé" onClick={() => updateFooterColumn(columnIndex, { ...column, links: column.links.filter((_, entryIndex) => entryIndex !== linkIndex) })}><Trash2 size={14} /></button></div>)}<div className="admin-config-item-actions"><button type="button" onClick={() => updateFooterColumn(columnIndex, { ...column, links: [...column.links, { label: 'Novo link', href: '/' }] })}><Plus size={14} /> Link</button><button type="button" onClick={() => updateSettings('columns', footer.columns.filter((_, index) => index !== columnIndex))}><Trash2 size={14} /> Remover coluna</button></div></div></fieldset>)}<button className="admin-secondary-button" type="button" onClick={() => updateSettings('columns', [...footer.columns, { id: `column-${Date.now()}`, heading: 'Nova coluna', links: [] }])}><Plus size={15} /> Adicionar coluna</button><div className="admin-form-grid admin-footer-settings"><label className="field-new"><span>Título da coluna de contato</span><input value={footer.contactHeading} onChange={(event) => updateFooterSetting('contactHeading', event.target.value)} /></label><label className="field-new"><span>Ação do WhatsApp</span><input value={footer.whatsappLabel} onChange={(event) => updateFooterSetting('whatsappLabel', event.target.value)} /></label><label className="field-new"><span>Ação do telefone</span><input value={footer.phoneLabel} onChange={(event) => updateFooterSetting('phoneLabel', event.target.value)} /></label><label className="field-new"><span>Contato sem número</span><input value={footer.missingPhone} onChange={(event) => updateFooterSetting('missingPhone', event.target.value)} /></label><label className="field-new"><span>Endereço não informado</span><input value={footer.missingAddress} onChange={(event) => updateFooterSetting('missingAddress', event.target.value)} /></label><label className="field-new"><span>Instagram sem perfil</span><input value={footer.instagramFallback} onChange={(event) => updateFooterSetting('instagramFallback', event.target.value)} /></label><label className="field-new"><span>Link de privacidade</span><input value={footer.privacyLabel} onChange={(event) => updateFooterSetting('privacyLabel', event.target.value)} /></label><label className="field-new"><span>Link de termos</span><input value={footer.termsLabel} onChange={(event) => updateFooterSetting('termsLabel', event.target.value)} /></label><label className="field-new field-full"><span>Copyright ({'{year}'} e {'{businessName}'} são substituídos automaticamente)</span><input value={footer.copyrightText} onChange={(event) => updateFooterSetting('copyrightText', event.target.value)} /></label></div></section>}

        {draft.section_key === 'contact.intro' && <section className="admin-special-config"><h4>Rótulos dos canais de contato</h4><p>Estes textos aparecem nos cartões de telefone, WhatsApp, Instagram, Facebook, endereço e no estado sem contatos.</p><div className="admin-form-grid">{(Object.entries(DEFAULT_CONTACT_LABELS) as [keyof typeof DEFAULT_CONTACT_LABELS, string][]).map(([key, fallback]) => <label className="field-new" key={key}><span>{({ phoneTitle: 'Título do telefone', phoneOnlyTitle: 'Título quando há só telefone', phoneAction: 'Ação de ligação', whatsappTitle: 'Título do WhatsApp', whatsappAction: 'Ação do WhatsApp', instagramTitle: 'Título do Instagram', instagramAction: 'Ação do Instagram', facebookTitle: 'Título do Facebook', facebookAction: 'Ação do Facebook', addressTitle: 'Título do endereço', addressAction: 'Ação do Google Maps', cityFallback: 'Cidade não informada', emptyTitle: 'Aviso sem contatos', emptyBody: 'Texto sem contatos', emptyAction: 'Ação sem contatos' } as Record<string, string>)[key] || key}</span><input value={contactLabels[key] ?? fallback} onChange={(event) => updateSettings('labels', { ...DEFAULT_CONTACT_LABELS, ...readRecord(draft.settings.labels), [key]: event.target.value })} /></label>)}</div></section>}

        {draft.section_key === 'layout.navigation' && <div className="admin-design-variants"><h4>Estilo da navegação</h4><DesignEditor title="Desktop" value={draft.design.desktop || {}} onChange={(value) => updateDesign(value, 'desktop')} showHeading={false} /><DesignEditor title="Mobile" value={draft.design.mobile || {}} onChange={(value) => updateDesign(value, 'mobile')} showHeading={false} /></div>}
        {draft.section_key !== 'layout.navigation' && <DesignEditor title="Estilo deste bloco" value={draft.design || {}} onChange={(value) => updateDesign(value)} showHeading={draft.section_key !== 'contact.hours'} />}

        {message && <div className={saveMutation.isError ? 'booking-feedback error' : 'booking-feedback'} role={saveMutation.isError ? 'alert' : 'status'}>{message}</div>}
        <div className="admin-form-actions"><span>Campos de conteúdo e aparência são salvos nesta seção.</span><button className="button button-gold" type="submit" disabled={saveMutation.isPending}>{saveMutation.isPending ? 'Salvando…' : <><Save size={15} /> Salvar seção</>}</button></div>
      </form>
    </div>
    {activeGroup?.id === 'contact' && <AdminContactPanel />}
  </div>;
}

function DesignEditor({ title, value, onChange, showHeading = true }: { title: string; value: SiteDesign; onChange: (value: SiteDesign) => void; showHeading?: boolean }) {
  const update = <K extends keyof SiteDesign>(key: K, next: SiteDesign[K] | '') => onChange({ ...value, [key]: next === '' ? undefined : next } as SiteDesign);
  const colors: { key: keyof SiteDesign; label: string; fallback: string }[] = [
    { key: 'backgroundColor', label: 'Fundo', fallback: '#141310' }, { key: 'textColor', label: 'Texto', fallback: '#c3bfb5' },
    ...(showHeading ? [{ key: 'headingColor' as const, label: 'Títulos', fallback: '#f2efe6' }] : []),
    { key: 'accentColor', label: 'Destaque / botões', fallback: '#ffc928' },
  ];
  return <details className="admin-design-editor"><summary>{title}: cores, tipografia e tamanhos</summary><div className="admin-form-grid"><div className="admin-design-colors field-full">{colors.map(({ key, label, fallback }) => <label className="admin-color-field" key={key}><span>{label}</span><input type="color" aria-label={`Cor de ${label.toLowerCase()}`} value={typeof value[key] === 'string' && /^#[\da-f]{6}$/i.test(value[key] as string) ? value[key] as string : fallback} onChange={(event) => update(key, event.target.value)} /><button type="button" onClick={() => update(key, '')}>Padrão</button></label>)}</div><label className="field-new"><span>Fonte do texto</span><select value={value.bodyFontFamily || ''} onChange={(event) => update('bodyFontFamily', event.target.value)}><option value="">Padrão do site</option>{fontFamilies.map(([font, label]) => <option key={font} value={font}>{label}</option>)}</select></label>{showHeading && <label className="field-new"><span>Fonte dos títulos</span><select value={value.headingFontFamily || ''} onChange={(event) => update('headingFontFamily', event.target.value)}><option value="">Padrão do site</option>{fontFamilies.map(([font, label]) => <option key={font} value={font}>{label}</option>)}</select></label>}<label className="field-new"><span>Tamanho do texto (px)</span><input type="number" min="8" max="32" value={value.bodyFontSize ?? ''} placeholder="Padrão" onChange={(event) => update('bodyFontSize', event.target.value === '' ? '' : Number(event.target.value))} /></label>{showHeading && <label className="field-new"><span>Tamanho dos títulos (px)</span><input type="number" min="18" max="124" value={value.headingFontSize ?? ''} placeholder="Padrão" onChange={(event) => update('headingFontSize', event.target.value === '' ? '' : Number(event.target.value))} /></label>}<label className="field-new"><span>Peso do texto</span><select value={value.bodyFontWeight ?? ''} onChange={(event) => update('bodyFontWeight', event.target.value === '' ? '' : Number(event.target.value))}><option value="">Padrão</option>{fontWeights.map((weight) => <option key={weight} value={weight}>{weight}</option>)}</select></label>{showHeading && <label className="field-new"><span>Peso dos títulos</span><select value={value.headingFontWeight ?? ''} onChange={(event) => update('headingFontWeight', event.target.value === '' ? '' : Number(event.target.value))}><option value="">Padrão</option>{fontWeights.map((weight) => <option key={weight} value={weight}>{weight}</option>)}</select></label>}</div></details>;
}
