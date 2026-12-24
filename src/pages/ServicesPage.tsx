import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Clock3, Scissors } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageMeta from '../components/PageMeta';
import SiteAction, { safeSiteAsset } from '../components/SiteAction';
import { loadCatalog } from '../lib/agenda';
import { isSiteSectionVisible, sectionContent, siteSectionStyle, useSiteSections } from '../lib/site-content';
const money = (cents: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
export default function ServicesPage() {
  const catalog = useQuery({ queryKey: ['catalog'], queryFn: loadCatalog });
  const site = useSiteSections();
  const hero = sectionContent(site.data, 'services.hero');
  const list = sectionContent(site.data, 'services.list');
  const services = catalog.data?.services ?? [];
  const heroImage = safeSiteAsset(hero.image_url, '/images/barber-cut.jpg');
  return <>
    <PageMeta title={hero.meta_title || 'Serviços'} description={hero.meta_description || 'Veja os serviços ativos e suas durações e preços cadastrados no catálogo da Barberestilo.'} />
    {isSiteSectionVisible(site.data, 'services.hero') && <section className="page-hero page-hero-services cms-editable" style={{ ...siteSectionStyle(hero), backgroundImage: `linear-gradient(107deg, var(--cms-background-color, #151411) 35%, color-mix(in srgb, var(--cms-background-color, #141310) 84%, transparent)), url("${heroImage}")` }}><p className="eyebrow"><span /> {hero.eyebrow}</p><h1>{hero.title}<br /><em>{hero.highlight}</em></h1><p>{hero.subtitle}</p>{hero.cta_label && <SiteAction className="button button-gold" to={hero.cta_url} fallback="/agendar">{hero.cta_label} <ArrowRight size={17} /></SiteAction>}</section>}
    {isSiteSectionVisible(site.data, 'services.list') && <section className="content-section section-wrap cms-editable" style={siteSectionStyle(list)}><div className="content-title-row"><div><p className="eyebrow dark-eyebrow">{list.eyebrow}</p><h2>{list.title}<em>{list.highlight ? ` ${list.highlight}` : ''}</em></h2></div><Scissors className="section-ornament" size={40} strokeWidth={1.2} /></div>
      {catalog.isPending ? <div className="catalog-message" role="status">Carregando catálogo…</div> : catalog.isError ? <div className="empty-catalog"><h3>Catálogo indisponível</h3><p>Configure as variáveis públicas do Supabase para buscar serviços reais do estabelecimento.</p></div> : services.length ? <div className="service-list">{services.map((service, index) => <article className="service-row" key={service.id}>{service.imageUrl && <img className="service-row-image" src={safeSiteAsset(service.imageUrl, '')} alt={`Imagem do serviço ${service.name}`} loading="lazy" />}<span className="service-row-number">{String(index + 1).padStart(2, '0')}</span><div><h3>{service.name}</h3><p>{service.description}</p>{service.category && <small className="service-category">{service.category}</small>}</div><span className="service-row-duration"><Clock3 size={15} /> {service.durationMinutes} min</span><strong>{money(service.priceCents)}</strong><Link className="service-row-cta" to={`/agendar?servico=${encodeURIComponent(service.id)}`} aria-label={`Agendar ${service.name}`}><ArrowRight size={18} /></Link></article>)}</div> : <div className="empty-catalog"><h3>Nenhum serviço publicado</h3><p>O responsável ainda precisa cadastrar e ativar os serviços reais. Preços e durações não são estimados.</p><Link className="text-link" to="/contato">Falar com a barbearia <ArrowRight size={15} /></Link></div>}
    </section>}
  </>;
}
