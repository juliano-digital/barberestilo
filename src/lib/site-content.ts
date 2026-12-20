import { useQuery } from '@tanstack/react-query';
import { requireSupabase } from './supabase';
import { isSupabaseConfigured } from './supabase';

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
};

const section = (
  section_key: string,
  page_key: string,
  label: string,
  values: Partial<SiteSection>,
): SiteSection => ({
  section_key, page_key, label, eyebrow: '', title: '', highlight: '', subtitle: '', body: '',
  secondary_title: '', secondary_body: '', image_url: '', image_alt: '', cta_label: '', cta_url: '',
  tertiary_title: '', tertiary_body: '',
  secondary_cta_label: '', secondary_cta_url: '', meta_title: '', meta_description: '', sort_order: 0,
  is_published: true, ...values,
});

export const defaultSiteSections: Record<string, SiteSection> = {
  'layout.header': section('layout.header', 'layout', 'Cabeçalho e marca', {
    eyebrow: 'BARBEARIA · ESTILO COM INTENÇÃO', title: 'BARBERESTILO', subtitle: 'Seu próximo corte começa com uma boa escolha.', cta_label: 'Agendar horário', cta_url: '/agendar',
  }),
  'layout.footer': section('layout.footer', 'layout', 'Rodapé', {
    body: 'Um espaço para cuidar do seu visual com atenção aos detalhes.',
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
    eyebrow: 'NOSSO CATÁLOGO', title: 'O cuidado certo', highlight: 'para o seu estilo.', subtitle: 'Serviços, valores e tempos exibidos são lidos do catálogo conectado à agenda.', image_url: '/images/barber-cut.jpg', image_alt: 'Fotografia ilustrativa de barbearia.', cta_label: 'Escolher horário', cta_url: '/agendar', meta_title: 'Serviços', meta_description: 'Veja serviços ativos, durações e preços cadastrados no catálogo.',
  }),
  'services.list': section('services.list', 'services', 'Serviços — catálogo', {
    eyebrow: 'SERVIÇOS DISPONÍVEIS', title: 'Escolha o seu.',
  }),
  'professionals.hero': section('professionals.hero', 'professionals', 'Profissionais — cabeçalho', {
    eyebrow: 'QUEM VAI CUIDAR DO SEU VISUAL', title: 'Seu estilo merece', highlight: 'boas mãos.', subtitle: 'Escolha um profissional disponível no momento de reservar seu horário.', image_url: '/images/barber-hero.jpg', image_alt: 'Fotografia ilustrativa de barbearia.', cta_label: 'Agendar com a equipe', cta_url: '/agendar', meta_title: 'Profissionais', meta_description: 'Conheça os profissionais ativos no catálogo da Barberestilo.',
  }),
  'professionals.list': section('professionals.list', 'professionals', 'Profissionais — equipe', {
    eyebrow: 'EQUIPE BARBERESTILO', title: 'Profissionais.',
  }),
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
  'contact.intro': section('contact.intro', 'contact', 'Contato — apresentação', {
    eyebrow: 'CONTATO', title: 'Estamos por aqui.',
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
  'privacy.data': section('privacy.data', 'legal', 'Privacidade — dados usados', {
    title: 'Dados usados no agendamento', body: 'O fluxo atual solicita nome, telefone e uma observação opcional para criar e organizar a reserva. O e-mail não é solicitado no agendamento como visitante.',
  }),
  'privacy.access': section('privacy.access', 'legal', 'Privacidade — finalidade e acesso', {
    title: 'Finalidade e acesso', body: 'As informações são usadas para identificar e administrar o atendimento. Contas administrativas precisam ser autorizadas explicitamente por um operador confiável.',
  }),
  'privacy.pending': section('privacy.pending', 'legal', 'Privacidade — pontos pendentes', {
    title: 'O que falta completar', body: 'O responsável deve informar a identidade do controlador, canal para solicitações dos titulares, prazos de retenção e procedimento de exclusão. Este texto não substitui revisão jurídica.',
  }),
  'terms.hero': section('terms.hero', 'legal', 'Termos — cabeçalho', {
    eyebrow: 'INFORMAÇÕES DE USO', title: 'Termos de', highlight: 'uso.', subtitle: 'Documento-base; precisa ser revisado pelo responsável antes da publicação.', meta_title: 'Termos de uso', meta_description: 'Informações sobre o uso da agenda online.',
  }),
  'terms.booking': section('terms.booking', 'legal', 'Termos — uso da agenda', {
    title: 'Uso da agenda online', body: 'Uma reserva só é confirmada após a resposta de persistência da operação no banco. A disponibilidade é consultada novamente no momento de salvar.',
  }),
  'terms.rules': section('terms.rules', 'legal', 'Termos — regras comerciais', {
    title: 'Regras comerciais', body: 'Políticas de cancelamento, reagendamento, atrasos, pagamentos, preços e horários devem ser fornecidas e aprovadas pelo estabelecimento. Não há pagamentos online habilitados neste sistema.',
  }),
  'terms.business': section('terms.business', 'legal', 'Termos — negócio', {
    title: 'Informações do negócio', body: 'Endereço, cidade, telefone, canais de contato, funcionamento e demais dados operacionais precisam ser configurados pelo responsável antes de disponibilizar o serviço ao público.',
  }),
};

export async function loadPublicSiteSections(): Promise<Record<string, SiteSection>> {
  const { data, error } = await requireSupabase()
    .from('site_sections')
    .select('section_key, page_key, label, eyebrow, title, highlight, subtitle, body, secondary_title, secondary_body, tertiary_title, tertiary_body, image_url, image_alt, cta_label, cta_url, secondary_cta_label, secondary_cta_url, meta_title, meta_description, sort_order, is_published')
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

export function sectionContent(
  sections: Record<string, SiteSection> | undefined,
  key: string,
): SiteSection {
  return removeRequestedSiteCopy({ ...(defaultSiteSections[key] || section(key, 'custom', key, {})), ...(sections?.[key] || {}) });
}

export function removeRequestedSiteCopy(section: SiteSection): SiteSection {
  const cleaned = { ...section };
  if (cleaned.section_key === 'home.intro') {
    cleaned.body = cleaned.body.replace(/\s*A agenda online mostra os serviços e profissionais ativos no catálogo\./, '').trim();
  }
  if (cleaned.section_key === 'home.team') {
    cleaned.subtitle = cleaned.subtitle.replace(/\s+no catálogo\./gi, '.');
  }
  if (cleaned.section_key === 'about.note') {
    if (cleaned.subtitle === 'Endereço, origem da barbearia, horários, fotos oficiais e políticas precisam ser confirmados pelo responsável. Até lá, esta página não atribui datas, credenciais ou depoimentos fictícios.') cleaned.subtitle = '';
    if (cleaned.cta_label === 'Ver contato configurado') cleaned.cta_label = '';
  }
  if (cleaned.section_key === 'contact.hero' && cleaned.subtitle === 'Use os canais que estiverem configurados pelo estabelecimento.') cleaned.subtitle = '';
  if (cleaned.section_key === 'contact.intro' && cleaned.subtitle === 'O formulário de mensagens será habilitado quando houver uma integração segura configurada para receber e proteger os envios.') cleaned.subtitle = '';
  return cleaned;
}

export function isSiteSectionVisible(sections: Record<string, SiteSection> | undefined, key: string) {
  // Quando o CMS respondeu, uma seção omitida significa que o administrador a despublicou.
  // Sem resposta do CMS, mantemos o conteúdo local atual como fallback de compatibilidade.
  return sections === undefined || Boolean(sections[key]);
}
