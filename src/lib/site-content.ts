import type { CSSProperties } from 'react';
import { useQuery } from '@tanstack/react-query';
import { requireSupabase, isSupabaseConfigured } from './supabase';

export type SiteDesign = {
  backgroundColor?: string;
  textColor?: string;
  headingColor?: string;
  accentColor?: string;
  bodyFontFamily?: string;
  headingFontFamily?: string;
  bodyFontSize?: number;
  headingFontSize?: number;
  bodyFontWeight?: number;
  headingFontWeight?: number;
};

export type SiteSection = {
  section_key: string;
  page_key: string;
  label: string;
  eyebrow: string;
  title: string;
  highlight: string;
  subtitle: string;
  body: string;
  secondary_title: string;
  secondary_body: string;
  tertiary_title: string;
  tertiary_body: string;
  image_url: string;
  image_alt: string;
  cta_label: string;
  cta_url: string;
  secondary_cta_label: string;
  secondary_cta_url: string;
  meta_title: string;
  meta_description: string;
  sort_order: number;
  is_published: boolean;
  design: SiteDesign & { desktop?: SiteDesign; mobile?: SiteDesign };
  settings: Record<string, unknown>;
};

export type SiteNavigationItem = {
  id: string;
  desktopLabel: string;
  mobileLabel: string;
  href: string;
  icon: string;
  showDesktop: boolean;
  showMobile: boolean;
  sortOrder: number;
};

export type FooterLink = { label: string; href: string };
export type FooterColumn = { id: string; heading: string; links: FooterLink[] };
export type FooterSettings = {
  columns: FooterColumn[];
  contactHeading: string;
  whatsappLabel: string;
  phoneLabel: string;
  missingPhone: string;
  missingAddress: string;
  instagramFallback: string;
  privacyLabel: string;
  termsLabel: string;
  copyrightText: string;
};

export const DEFAULT_NAVIGATION_ITEMS: SiteNavigationItem[] = [
  { id: 'home', desktopLabel: 'Início', mobileLabel: 'Início', href: '/', icon: 'House', showDesktop: true, showMobile: true, sortOrder: 10 },
  { id: 'services', desktopLabel: 'Serviços', mobileLabel: 'Serviços', href: '/servicos', icon: 'Scissors', showDesktop: true, showMobile: true, sortOrder: 20 },
  { id: 'professionals', desktopLabel: 'Profissionais', mobileLabel: 'Equipe', href: '/profissionais', icon: 'UsersRound', showDesktop: true, showMobile: true, sortOrder: 30 },
  { id: 'about', desktopLabel: 'A Barberestilo', mobileLabel: 'Sobre', href: '/sobre', icon: 'Info', showDesktop: true, showMobile: true, sortOrder: 40 },
  { id: 'contact', desktopLabel: 'Contato', mobileLabel: 'Contato', href: '/contato', icon: 'Phone', showDesktop: true, showMobile: true, sortOrder: 50 },
];

export const DEFAULT_FOOTER_SETTINGS: FooterSettings = {
  columns: [
    { id: 'explore', heading: 'Explore', links: [
      { label: 'Serviços', href: '/servicos' }, { label: 'Profissionais', href: '/profissionais' },
      { label: 'A Barberestilo', href: '/sobre' }, { label: 'Contato', href: '/contato' },
    ] },
    { id: 'booking', heading: 'Agendamento', links: [
      { label: 'Reservar horário', href: '/agendar' }, { label: 'Área administrativa', href: '/admin' },
    ] },
  ],
  contactHeading: 'Encontre a gente',
  whatsappLabel: 'Falar pelo WhatsApp',
  phoneLabel: 'Ligar para a Barberestilo',
  missingPhone: 'Telefone a configurar',
  missingAddress: 'Endereço ainda não informado.',
  instagramFallback: 'Instagram a configurar',
  privacyLabel: 'Privacidade',
  termsLabel: 'Termos',
  copyrightText: '© {year} {businessName}',
};

export const DEFAULT_CONTACT_LABELS = {
  phoneTitle: 'TELEFONE', phoneOnlyTitle: 'LIGUE PARA NÓS', phoneAction: 'Fazer uma ligação',
  whatsappTitle: 'WHATSAPP', whatsappAction: 'Iniciar conversa', instagramTitle: 'INSTAGRAM',
  instagramAction: 'Visitar perfil', facebookTitle: 'FACEBOOK', facebookAction: 'Visitar página',
  addressTitle: 'ENDEREÇO', addressAction: 'Ver no mapa', cityFallback: 'Cidade a confirmar',
  emptyTitle: 'Informações de contato pendentes',
  emptyBody: 'Telefone/WhatsApp, endereço e perfil social ainda precisam ser informados nas configurações administrativas.',
  emptyAction: 'Área administrativa',
};

const section = (
  section_key: string,
  page_key: string,
  label: string,
  values: Partial<SiteSection>,
): SiteSection => ({
  section_key, page_key, label, eyebrow: '', title: '', highlight: '', subtitle: '', body: '',
  secondary_title: '', secondary_body: '', tertiary_title: '', tertiary_body: '', image_url: '', image_alt: '',
  cta_label: '', cta_url: '', secondary_cta_label: '', secondary_cta_url: '', meta_title: '', meta_description: '',
  sort_order: 0, is_published: true, design: {}, settings: {}, ...values,
});

export const defaultSiteSections: Record<string, SiteSection> = {
  'layout.header': section('layout.header', 'layout', 'Cabeçalho e chamada', {
    title: 'BARBERESTILO', subtitle: 'Seu próximo corte começa com uma boa escolha.', cta_label: 'Agendar horário', cta_url: '/agendar',
  }),
  'layout.navigation': section('layout.navigation', 'layout', 'Navbar — desktop e mobile', {
    settings: { items: DEFAULT_NAVIGATION_ITEMS }, sort_order: 2,
  }),
  'layout.footer': section('layout.footer', 'layout', 'Footer', {
    body: 'Um espaço para cuidar do seu visual com atenção aos detalhes.', settings: DEFAULT_FOOTER_SETTINGS, sort_order: 3,
  }),
  'home.hero': section('home.hero', 'home', 'Início — destaque principal', {
    eyebrow: 'CORTE, CUIDADO E PRESENÇA', title: 'Seu estilo.', highlight: 'Sua assinatura.', subtitle: 'Um bom corte não muda quem você é. Ele revela o que já estava aí.', image_url: '/images/barber-hero.jpg', image_alt: 'Fotografia ilustrativa de atendimento em barbearia.', cta_label: 'Agendar meu horário', cta_url: '/agendar', secondary_cta_label: 'Conhecer os serviços', secondary_cta_url: '/servicos', meta_title: 'Estilo que começa com você', meta_description: 'Conheça os serviços e escolha um horário para seu próximo atendimento.',
  }),
  'home.intro': section('home.intro', 'home', 'Início — apresentação', {
    eyebrow: 'BARBERESTILO · UM BOM COMEÇO', title: 'Detalhe por detalhe.', highlight: 'Do seu jeito.', body: 'Escolha um serviço, encontre um horário disponível e venha cuidar do visual.', secondary_title: 'Um corte pensado para você.', secondary_body: 'Seu estilo começa na conversa e aparece nos detalhes.', cta_label: 'Conheça a proposta', cta_url: '/sobre',
  }),
  'home.services': section('home.services', 'home', 'Início — serviços em destaque', {
    eyebrow: 'O QUE VOCÊ PROCURA?', title: 'Encontre seu', highlight: 'próximo visual.', cta_label: 'Ver todos os serviços', cta_url: '/servicos',
  }),
  'home.experience': section('home.experience', 'home', 'Início — agendamento', {
    eyebrow: 'O SEU TEMPO IMPORTA', title: 'Um horário reservado.', highlight: 'Um momento seu.', subtitle: 'Consulte os horários abertos para cada profissional e serviço. A confirmação acontece depois que a reserva for gravada no sistema.', image_url: '/images/barbershop-interior.jpg', image_alt: 'Interior de barbearia em fotografia ilustrativa.', cta_label: 'Encontrar um horário', cta_url: '/agendar',
  }),
  'home.team': section('home.team', 'home', 'Início — profissionais', {
    eyebrow: 'QUEM CUIDA DO SEU VISUAL', title: 'Encontre o profissional', highlight: 'que combina com você.', cta_label: 'Conhecer profissionais', cta_url: '/profissionais',
  }),
  'home.cta': section('home.cta', 'home', 'Início — chamada final', {
    eyebrow: 'SEU PRÓXIMO CAPÍTULO', title: 'Pronto para renovar', highlight: 'o visual?', cta_label: 'Agendar agora', cta_url: '/agendar',
  }),
  'services.hero': section('services.hero', 'services', 'Serviços — cabeçalho', {
    eyebrow: 'NOSSO CATÁLOGO', title: 'O cuidado certo', highlight: 'para o seu estilo.', subtitle: 'Serviços, valores e tempos exibidos são lidos do catálogo conectado à agenda.', image_url: '/images/barber-cut.jpg', image_alt: 'Fotografia ilustrativa de barbearia.', cta_label: 'Escolher horário', cta_url: '/agendar', meta_title: 'Serviços', meta_description: 'Veja os serviços ativos e suas durações e preços cadastrados no catálogo.',
  }),
  'services.list': section('services.list', 'services', 'Serviços — catálogo', { eyebrow: 'SERVIÇOS DISPONÍVEIS', title: 'Escolha o seu.' }),
  'professionals.hero': section('professionals.hero', 'professionals', 'Profissionais — cabeçalho', {
    eyebrow: 'QUEM VAI CUIDAR DO SEU VISUAL', title: 'Seu estilo merece', highlight: 'boas mãos.', subtitle: 'Escolha um profissional disponível no momento de reservar seu horário.', image_url: '/images/barber-hero.jpg', image_alt: 'Fotografia ilustrativa de barbearia.', cta_label: 'Agendar com a equipe', cta_url: '/agendar', meta_title: 'Profissionais', meta_description: 'Conheça os profissionais ativos no catálogo da Barberestilo.',
  }),
  'professionals.list': section('professionals.list', 'professionals', 'Profissionais — equipe', { eyebrow: 'EQUIPE BARBERESTILO', title: 'Profissionais.' }),
  'about.hero': section('about.hero', 'about', 'Sobre — cabeçalho', {
    eyebrow: 'A BARBERESTILO', title: 'Estilo não se explica.', highlight: 'Se expressa.', subtitle: 'Um lugar para cuidar do visual com atenção, respeito ao seu tempo e espaço para ser você.', image_url: '/images/barbershop-interior.jpg', image_alt: 'Fotografia ilustrativa de ambiente de barbearia.', cta_label: 'Venha conhecer', cta_url: '/agendar', meta_title: 'A Barberestilo', meta_description: 'Conheça a proposta da Barberestilo.',
  }),
  'about.story': section('about.story', 'about', 'Sobre — história e valores', {
    eyebrow: 'NOSSA IDEIA', title: 'Um visual que', highlight: 'faz sentido para você.', subtitle: 'A Barberestilo foi pensada para unir cuidado pessoal e identidade. A história oficial, os valores e os detalhes do espaço devem ser preenchidos pelo responsável antes da publicação.', secondary_title: 'Personalidade', secondary_body: 'Seu estilo, suas escolhas.', tertiary_title: 'Atenção', tertiary_body: 'Detalhes importam.', image_url: '/images/barber-cut.jpg', image_alt: 'Fotografia ilustrativa de um corte de cabelo.',
  }),
  'about.note': section('about.note', 'about', 'Sobre — informações a confirmar', {
    eyebrow: 'ANTES DE PUBLICAR', title: 'Uma marca pronta para receber', highlight: 'a sua história.', cta_url: '/contato',
  }),
  'contact.hero': section('contact.hero', 'contact', 'Contato — cabeçalho', {
    eyebrow: 'FALE COM A GENTE', title: 'Vamos conversar', highlight: 'sobre seu estilo?', meta_title: 'Contato', meta_description: 'Consulte os canais de contato configurados para a Barberestilo.',
  }),
  'contact.intro': section('contact.intro', 'contact', 'Contato — apresentação e canais', {
    eyebrow: 'CONTATO', title: 'Estamos por aqui.', settings: { labels: DEFAULT_CONTACT_LABELS },
  }),
  'contact.hours': section('contact.hours', 'contact', 'Contato — horários', {
    subtitle: 'Horários de funcionamento e localização só serão exibidos depois que forem configurados com os dados oficiais.',
  }),
  'booking.hero': section('booking.hero', 'booking', 'Agendamento — cabeçalho', {
    eyebrow: 'AGENDA BARBERESTILO', title: 'Seu próximo', highlight: 'bom momento.', subtitle: 'Selecione os detalhes e confirme sua reserva online.', meta_title: 'Agendar horário', meta_description: 'Escolha serviço, profissional, data e horário para enviar uma reserva à Barberestilo.',
  }),
  'privacy.hero': section('privacy.hero', 'legal', 'Privacidade — cabeçalho', {
    eyebrow: 'TRANSPARÊNCIA', title: 'Política de', highlight: 'privacidade.', subtitle: 'Documento-base; precisa ser revisado pelo responsável antes da publicação.', meta_title: 'Privacidade', meta_description: 'Informações sobre dados usados no agendamento.',
  }),
  'privacy.data': section('privacy.data', 'legal', 'Privacidade — dados usados', { title: 'Dados usados no agendamento', body: 'O fluxo atual solicita nome, telefone e uma observação opcional para criar e organizar a reserva. O e-mail não é solicitado no agendamento como visitante.' }),
  'privacy.access': section('privacy.access', 'legal', 'Privacidade — finalidade e acesso', { title: 'Finalidade e acesso', body: 'As informações são usadas para identificar e administrar o atendimento. Contas administrativas precisam ser autorizadas explicitamente por um operador confiável.' }),
  'privacy.pending': section('privacy.pending', 'legal', 'Privacidade — pontos pendentes', { title: 'O que falta completar', body: 'O responsável deve informar a identidade do controlador, canal para solicitações dos titulares, prazos de retenção e procedimento de exclusão. Este texto não substitui revisão jurídica.' }),
  'terms.hero': section('terms.hero', 'legal', 'Termos — cabeçalho', {
    eyebrow: 'INFORMAÇÕES DE USO', title: 'Termos de', highlight: 'uso.', subtitle: 'Documento-base; precisa ser revisado pelo responsável antes da publicação.', meta_title: 'Termos de uso', meta_description: 'Informações sobre o uso da agenda online.',
  }),
  'terms.booking': section('terms.booking', 'legal', 'Termos — uso da agenda', { title: 'Uso da agenda online', body: 'Uma reserva só é confirmada após a resposta de persistência da operação no banco. A disponibilidade é consultada novamente no momento de salvar.' }),
  'terms.rules': section('terms.rules', 'legal', 'Termos — regras comerciais', { title: 'Regras comerciais', body: 'Políticas de cancelamento, reagendamento, atrasos, pagamentos, preços e horários devem ser fornecidas e aprovadas pelo estabelecimento. Não há pagamentos online habilitados neste sistema.' }),
  'terms.business': section('terms.business', 'legal', 'Termos — negócio', { title: 'Informações do negócio', body: 'Endereço, cidade, telefone, canais de contato, funcionamento e demais dados operacionais precisam ser configurados pelo responsável antes de disponibilizar o serviço ao público.' }),
};

const CMS_COLUMNS = 'section_key, page_key, label, eyebrow, title, highlight, subtitle, body, secondary_title, secondary_body, tertiary_title, tertiary_body, image_url, image_alt, cta_label, cta_url, secondary_cta_label, secondary_cta_url, meta_title, meta_description, sort_order, is_published, design, settings';

export async function loadPublicSiteSections(): Promise<Record<string, SiteSection>> {
  const { data, error } = await requireSupabase()
    .from('site_sections')
    .select(CMS_COLUMNS)
    .eq('is_published', true)
    .order('sort_order');
  if (error) throw error;
  return Object.fromEntries(((data || []) as SiteSection[]).map((item) => [item.section_key, item]));
}

export function useSiteSections() {
  return useQuery({
    queryKey: ['site-content-public'],
    queryFn: loadPublicSiteSections,
    enabled: isSupabaseConfigured,
    staleTime: 60_000,
    retry: false,
  });
}

export function sectionContent(sections: Record<string, SiteSection> | undefined, key: string): SiteSection {
  return removeRequestedSiteCopy({ ...(defaultSiteSections[key] || section(key, 'custom', key, {})), ...(sections?.[key] || {}) });
}

export function removeRequestedSiteCopy(section: SiteSection): SiteSection {
  const cleaned = { ...section };
  if (cleaned.section_key === 'home.intro') {
    cleaned.body = cleaned.body.replace(/\s*A agenda online mostra os serviços e profissionais ativos no catálogo\./, '').trim();
  }
  if (cleaned.section_key === 'home.team') cleaned.subtitle = cleaned.subtitle.replace(/\s+no catálogo\./gi, '.');
  if (cleaned.section_key === 'about.note') {
    if (cleaned.subtitle === 'Endereço, origem da barbearia, horários, fotos oficiais e políticas precisam ser confirmados pelo responsável. Até lá, esta página não atribui datas, credenciais ou depoimentos fictícios.') cleaned.subtitle = '';
    if (cleaned.cta_label === 'Ver contato configurado') cleaned.cta_label = '';
  }
  if (cleaned.section_key === 'contact.hero' && cleaned.subtitle === 'Use os canais que estiverem configurados pelo estabelecimento.') cleaned.subtitle = '';
  if (cleaned.section_key === 'contact.intro' && cleaned.subtitle === 'O formulário de mensagens será habilitado quando houver uma integração segura configurada para receber e proteger os envios.') cleaned.subtitle = '';
  return cleaned;
}

export function isSiteSectionVisible(sections: Record<string, SiteSection> | undefined, key: string) {
  return sections === undefined || Boolean(sections[key]);
}

export function siteNavigationItems(section: SiteSection | undefined): SiteNavigationItem[] {
  const raw = section?.settings?.items;
  if (!Array.isArray(raw)) return DEFAULT_NAVIGATION_ITEMS;
  return raw.filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
    .map((item, index) => ({
      id: typeof item.id === 'string' ? item.id : `item-${index}`,
      desktopLabel: typeof item.desktopLabel === 'string' ? item.desktopLabel : '',
      mobileLabel: typeof item.mobileLabel === 'string' ? item.mobileLabel : '',
      href: typeof item.href === 'string' ? item.href : '/',
      icon: typeof item.icon === 'string' ? item.icon : 'House',
      showDesktop: item.showDesktop !== false,
      showMobile: item.showMobile !== false,
      sortOrder: Number.isFinite(Number(item.sortOrder)) ? Number(item.sortOrder) : index,
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function footerSettings(section: SiteSection | undefined): FooterSettings {
  const input = section?.settings || {};
  const rawColumns = input.columns;
  const columns = Array.isArray(rawColumns) ? rawColumns.flatMap((raw, index) => {
    if (typeof raw !== 'object' || raw === null) return [];
    const column = raw as Record<string, unknown>;
    const links = Array.isArray(column.links) ? column.links.flatMap((rawLink) => {
      if (typeof rawLink !== 'object' || rawLink === null) return [];
      const link = rawLink as Record<string, unknown>;
      return [{ label: typeof link.label === 'string' ? link.label : '', href: typeof link.href === 'string' ? link.href : '/' }];
    }) : [];
    return [{ id: typeof column.id === 'string' ? column.id : `column-${index}`, heading: typeof column.heading === 'string' ? column.heading : '', links }];
  }) : DEFAULT_FOOTER_SETTINGS.columns;
  const value = (key: keyof Omit<FooterSettings, 'columns'>) => typeof input[key] === 'string' ? input[key] as string : DEFAULT_FOOTER_SETTINGS[key];
  return {
    columns,
    contactHeading: value('contactHeading'), whatsappLabel: value('whatsappLabel'), phoneLabel: value('phoneLabel'),
    missingPhone: value('missingPhone'), missingAddress: value('missingAddress'), instagramFallback: value('instagramFallback'),
    privacyLabel: value('privacyLabel'), termsLabel: value('termsLabel'), copyrightText: value('copyrightText'),
  };
}

export function contactLabels(section: SiteSection | undefined) {
  const raw = section?.settings?.labels;
  if (typeof raw !== 'object' || raw === null) return DEFAULT_CONTACT_LABELS;
  const labels = raw as Record<string, unknown>;
  return Object.fromEntries(Object.entries(DEFAULT_CONTACT_LABELS).map(([key, fallback]) => [key, typeof labels[key] === 'string' ? labels[key] : fallback])) as typeof DEFAULT_CONTACT_LABELS;
}

const safeColor = (value: unknown) => typeof value === 'string' && /^#[\da-f]{6}$/i.test(value) ? value : undefined;
const safeFontFamily = (value: unknown) => typeof value === 'string' && [
  'Inter, "Avenir Next", Avenir, Arial, sans-serif', 'Impact, "Arial Narrow", "Roboto Condensed", sans-serif',
  'Arial, sans-serif', 'Georgia, serif', 'Trebuchet MS, sans-serif', 'system-ui, sans-serif',
].includes(value) ? value : undefined;
const safeFontSize = (value: unknown, min: number, max: number) => {
  const number = Number(value);
  return Number.isFinite(number) && number >= min && number <= max ? `${number}px` : undefined;
};
const safeFontWeight = (value: unknown) => [300, 400, 500, 600, 700, 800, 900].includes(Number(value)) ? String(value) : undefined;

type CmsStyleProperties = CSSProperties & Record<`--${string}`, string | undefined>;
export function siteSectionStyle(section: SiteSection, variant?: 'desktop' | 'mobile'): CSSProperties {
  const design = (variant ? section.design?.[variant] : undefined) || section.design || {};
  const style: CmsStyleProperties = {
    '--cms-background-color': safeColor(design.backgroundColor),
    '--cms-text-color': safeColor(design.textColor),
    '--cms-heading-color': safeColor(design.headingColor),
    '--cms-accent-color': safeColor(design.accentColor),
    '--cms-body-font': safeFontFamily(design.bodyFontFamily),
    '--cms-heading-font': safeFontFamily(design.headingFontFamily),
    '--cms-body-size': safeFontSize(design.bodyFontSize, 8, 32),
    '--cms-heading-size': safeFontSize(design.headingFontSize, 18, 124),
    '--cms-body-weight': safeFontWeight(design.bodyFontWeight),
    '--cms-heading-weight': safeFontWeight(design.headingFontWeight),
    backgroundColor: safeColor(design.backgroundColor),
    color: safeColor(design.textColor),
    fontFamily: safeFontFamily(design.bodyFontFamily),
    fontSize: safeFontSize(design.bodyFontSize, 8, 32),
    fontWeight: safeFontWeight(design.bodyFontWeight) as CSSProperties['fontWeight'],
  };
  Object.keys(style).forEach((key) => style[key as keyof CmsStyleProperties] === undefined && delete style[key as keyof CmsStyleProperties]);
  return style;
}

export function siteNavigationStyle(section: SiteSection): CSSProperties {
  const result: CmsStyleProperties = {};
  (['desktop', 'mobile'] as const).forEach((variant) => {
    const design = section.design?.[variant] || {};
    const prefix = `--nav-${variant}-`;
    const values: Record<string, string | undefined> = {
      background: safeColor(design.backgroundColor), text: safeColor(design.textColor), heading: safeColor(design.headingColor), accent: safeColor(design.accentColor),
      'body-font': safeFontFamily(design.bodyFontFamily), 'heading-font': safeFontFamily(design.headingFontFamily),
      'body-size': safeFontSize(design.bodyFontSize, 8, 32), 'heading-size': safeFontSize(design.headingFontSize, 18, 124),
      'body-weight': safeFontWeight(design.bodyFontWeight), 'heading-weight': safeFontWeight(design.headingFontWeight),
    };
    Object.entries(values).forEach(([name, value]) => { if (value) result[`${prefix}${name}` as `--${string}`] = value; });
  });
  return result;
}
