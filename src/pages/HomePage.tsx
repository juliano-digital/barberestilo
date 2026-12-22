import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowDown, ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Clock3, Pause, Play, Scissors, Sparkles } from 'lucide-react';
import PageMeta from '../components/PageMeta';
import SiteAction, { safeSiteAsset } from '../components/SiteAction';
import { businessConfig } from '../lib/business';
import { loadCatalog } from '../lib/agenda';
import { isSiteSectionVisible, sectionContent, useSiteSections } from '../lib/site-content';
const money = (cents: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
const heroSlides = ['/images/home-hero-1.png', '/images/home-hero-2.png', '/images/home-hero-3.png'];
export default function HomePage() {
  const catalog = useQuery({ queryKey: ['catalog'], queryFn: loadCatalog });
  const site = useSiteSections();
  const [activeHeroSlide, setActiveHeroSlide] = useState(0);
  const [isHeroPaused, setIsHeroPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [isHeroHovered, setIsHeroHovered] = useState(false);
  const [isHeroFocused, setIsHeroFocused] = useState(false);
  useEffect(() => {
    if (isHeroPaused || isHeroHovered || isHeroFocused) return;
    const intervalId = window.setInterval(() => {
      setActiveHeroSlide((current) => (current + 1) % heroSlides.length);
    }, 6500);
    return () => window.clearInterval(intervalId);
  }, [isHeroPaused, isHeroHovered, isHeroFocused]);
  const content = site.data;
  const hero = sectionContent(content, 'home.hero');
  const intro = sectionContent(content, 'home.intro');
  const servicesSection = sectionContent(content, 'home.services');
  const experience = sectionContent(content, 'home.experience');
  const team = sectionContent(content, 'home.team');
  const finalCta = sectionContent(content, 'home.cta');
  const experienceImage = safeSiteAsset(experience.image_url, '/images/barbershop-interior.jpg');
  const services = catalog.data?.services ?? [];
  const barbers = catalog.data?.barbers ?? [];
  return <>
    <PageMeta title={hero.meta_title || 'Estilo que começa com você'} description={hero.meta_description || 'Conheça os serviços da Barberestilo e escolha um horário para seu próximo atendimento.'} />
    {isSiteSectionVisible(content, 'home.hero') && <section className="hero-section">
      <div className="hero-copy"><p className="eyebrow"><span /> {hero.eyebrow}</p><h1>{hero.title}<br /><em>{hero.highlight}</em></h1><p className="hero-description">{hero.subtitle}</p>
        <div className="hero-actions"><SiteAction className="button button-gold" to={hero.cta_url} fallback="/agendar">{hero.cta_label || 'Agendar meu horário'} <ArrowRight size={17} /></SiteAction><SiteAction className="text-link" to={hero.secondary_cta_url} fallback="/servicos">{hero.secondary_cta_label || 'Conhecer os serviços'} <ArrowDown size={15} /></SiteAction></div>
        <div className="hero-proof"><span><Scissors size={15} /> Atendimento por horário</span><span><CalendarDays size={15} /> Reserva online</span></div>
      </div>
      <div className="hero-visual" role="region" aria-roledescription="carrossel" aria-label="Imagens da barbearia" onMouseEnter={() => setIsHeroHovered(true)} onMouseLeave={() => setIsHeroHovered(false)} onFocus={() => setIsHeroFocused(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsHeroFocused(false); }}>
        {heroSlides.map((image, index) => <img key={image} className={`hero-slide${activeHeroSlide === index ? ' is-active' : ''}`} src={image} alt="" aria-hidden="true" fetchPriority={index === 0 ? 'high' : 'auto'} />)}
        <div className="hero-visual-shade" aria-hidden="true" />
        <div className="hero-side-label">{businessConfig.name.toUpperCase()} <span>—</span> VISUAL EM PRIMEIRO PLANO</div>
        <div className="hero-stamp" aria-hidden="true"><span>SEU</span><strong>ESTILO</strong><span>EM CADA DETALHE</span></div>
        <div className="hero-carousel-controls" role="group" aria-label="Controles do carrossel">
          <button className="hero-carousel-arrow" type="button" aria-label={isHeroPaused ? 'Iniciar rotação das imagens' : 'Pausar rotação das imagens'} onClick={() => setIsHeroPaused((paused) => !paused)}>{isHeroPaused ? <Play size={15} /> : <Pause size={15} />}</button>
          <button className="hero-carousel-arrow" type="button" aria-label="Imagem anterior" onClick={() => setActiveHeroSlide((current) => (current - 1 + heroSlides.length) % heroSlides.length)}><ChevronLeft size={17} /></button>
          <div className="hero-carousel-dots" role="group" aria-label="Selecionar imagem">
            {heroSlides.map((image, index) => <button key={image} className={`hero-carousel-dot${activeHeroSlide === index ? ' is-active' : ''}`} type="button" aria-label={`Mostrar imagem ${index + 1}`} aria-pressed={activeHeroSlide === index} onClick={() => setActiveHeroSlide(index)} />)}
          </div>
          <button className="hero-carousel-arrow" type="button" aria-label="Próxima imagem" onClick={() => setActiveHeroSlide((current) => (current + 1) % heroSlides.length)}><ChevronRight size={17} /></button>
        </div>
      </div>
    </section>}
    {isSiteSectionVisible(content, 'home.intro') && <section className="intro-section section-wrap"><div className="intro-mark" aria-hidden="true">B<span>.</span></div><div className="intro-content"><p className="eyebrow dark-eyebrow">{intro.eyebrow}</p><h2>{intro.title}<br /><em>{intro.highlight}</em></h2><p>{intro.body}</p><SiteAction className="text-link dark-link" to={intro.cta_url} fallback="/sobre">{intro.cta_label || 'Conheça a proposta'} <ArrowRight size={15} /></SiteAction></div><div className="intro-card"><span className="intro-card-icon"><Sparkles size={22} /></span><span className="intro-card-number">01 / 03</span><h3>{intro.secondary_title}</h3><p>{intro.secondary_body}</p></div></section>}
    {isSiteSectionVisible(content, 'home.services') && <section className="service-preview-section"><div className="section-wrap"><div className="section-heading"><div><p className="eyebrow"><span /> {servicesSection.eyebrow}</p><h2>{servicesSection.title}<br /><em>{servicesSection.highlight}</em></h2></div><SiteAction className="outline-link" to={servicesSection.cta_url} fallback="/servicos">{servicesSection.cta_label || 'Ver todos os serviços'} <ArrowRight size={16} /></SiteAction></div>
      {catalog.isPending ? <div className="catalog-message" role="status">Carregando o catálogo…</div> : catalog.isError ? <div className="catalog-message" role="status">O catálogo ficará disponível quando a conexão com o Supabase estiver configurada.</div> : services.length ? <div className="service-preview-grid">{services.slice(0, 3).map((service, index) => <article className="service-preview-card" key={service.id}><div className="service-preview-image"><img src={safeSiteAsset(service.imageUrl || '', index % 2 === 0 ? '/images/barber-cut.jpg' : '/images/barbershop-interior.jpg')} alt={service.imageUrl ? `Imagem do serviço ${service.name}` : 'Fotografia ilustrativa de barbearia.'} loading="lazy" /><span className="service-index">0{index + 1}</span></div><div className="service-preview-copy"><div><h3>{service.name}</h3><span><Clock3 size={14} /> {service.durationMinutes} min</span></div><p>{service.description}</p><div className="service-preview-bottom"><strong>{money(service.priceCents)}</strong><SiteAction to={`/agendar?servico=${encodeURIComponent(service.id)}`} ariaLabel={`Agendar ${service.name}`}><ArrowRight size={18} /></SiteAction></div></div></article>)}</div> : <div className="empty-catalog"><h3>Serviços em atualização</h3><p>O catálogo ainda não tem serviços publicados. O responsável poderá ativá-los no painel administrativo.</p><SiteAction className="text-link" to="/contato">Ver informações de contato <ArrowRight size={15} /></SiteAction></div>}
    </div></section>}
    {isSiteSectionVisible(content, 'home.experience') && <section className="experience-section section-wrap"><div className="experience-image"><img src={experienceImage} alt={experience.image_alt || 'Fotografia ilustrativa de ambiente de barbearia.'} loading="lazy" /></div><div className="experience-copy"><p className="eyebrow dark-eyebrow">{experience.eyebrow}</p><h2>{experience.title}<br /><em>{experience.highlight}</em></h2><p>{experience.subtitle}</p><SiteAction className="button button-dark" to={experience.cta_url} fallback="/agendar">{experience.cta_label || 'Encontrar um horário'} <ArrowRight size={17} /></SiteAction><div className="experience-facts"><span><CalendarDays size={17} /> Disponibilidade atualizada</span><span><Clock3 size={17} /> Duração por serviço</span></div></div></section>}
    {isSiteSectionVisible(content, 'home.team') && <section className="team-strip"><div className="section-wrap team-strip-inner"><div><p className="eyebrow"><span /> {team.eyebrow}</p><h2>{team.title}<br /><em>{team.highlight}</em></h2></div><div className="team-strip-right"><p>{team.subtitle || (catalog.isError ? 'Os perfis serão exibidos após configurar a conexão com a agenda.' : barbers.length ? `${barbers.length} profissional(is) ativo(s).` : 'Perfis profissionais serão exibidos assim que forem cadastrados.')}</p><SiteAction className="outline-link light-outline" to={team.cta_url} fallback="/profissionais">{team.cta_label || 'Conhecer profissionais'} <ArrowRight size={16} /></SiteAction></div></div></section>}
    {isSiteSectionVisible(content, 'home.cta') && <section className="final-cta section-wrap"><span className="final-cta-mark"><Scissors size={23} /></span><div><p className="eyebrow dark-eyebrow">{finalCta.eyebrow}</p><h2>{finalCta.title}<br /><em>{finalCta.highlight}</em></h2></div><SiteAction className="button button-gold" to={finalCta.cta_url} fallback="/agendar">{finalCta.cta_label || 'Agendar agora'} <ArrowRight size={17} /></SiteAction><span className="final-cta-name">{businessConfig.name.toUpperCase()}</span></section>}
  </>;
}
