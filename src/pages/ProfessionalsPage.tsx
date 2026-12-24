import { useQuery } from '@tanstack/react-query';
import { ArrowRight, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageMeta from '../components/PageMeta';
import SiteAction, { safeSiteAsset } from '../components/SiteAction';
import { loadCatalog } from '../lib/agenda';
import { isSiteSectionVisible, sectionContent, siteSectionStyle, useSiteSections } from '../lib/site-content';
export default function ProfessionalsPage() {
  const catalog = useQuery({ queryKey: ['catalog'], queryFn: loadCatalog });
  const site = useSiteSections();
  const hero = sectionContent(site.data, 'professionals.hero');
  const list = sectionContent(site.data, 'professionals.list');
  const barbers = catalog.data?.barbers ?? [];
  const heroImage = safeSiteAsset(hero.image_url, '/images/barber-hero.jpg');
  return <>
    <PageMeta title={hero.meta_title || 'Profissionais'} description={hero.meta_description || 'Conheça os profissionais ativos no catálogo da Barberestilo.'} />
    {isSiteSectionVisible(site.data, 'professionals.hero') && <section className="page-hero page-hero-team cms-editable" style={{ ...siteSectionStyle(hero), backgroundImage: `linear-gradient(105deg, var(--cms-background-color, #141310) 38%, color-mix(in srgb, var(--cms-background-color, #12110e) 72%, transparent)), url("${heroImage}")` }}><p className="eyebrow"><span /> {hero.eyebrow}</p><h1>{hero.title}<br /><em>{hero.highlight}</em></h1><p>{hero.subtitle}</p>{hero.cta_label && <SiteAction className="button button-gold" to={hero.cta_url} fallback="/agendar">{hero.cta_label} <ArrowRight size={17} /></SiteAction>}</section>}
    {isSiteSectionVisible(site.data, 'professionals.list') && <section className="content-section section-wrap cms-editable" style={siteSectionStyle(list)}><div className="content-title-row"><div><p className="eyebrow dark-eyebrow">{list.eyebrow}</p><h2>{list.title}<em>{list.highlight ? ` ${list.highlight}` : ''}</em></h2></div><UserRound className="section-ornament" size={38} strokeWidth={1.2} /></div>
      {catalog.isPending ? <div className="catalog-message" role="status">Carregando profissionais…</div> : catalog.isError ? <div className="empty-catalog"><h3>Perfis indisponíveis</h3><p>Os perfis serão carregados quando a conexão com o Supabase estiver configurada.</p></div> : barbers.length ? <div className="professional-grid">{barbers.map((barber, index) => <article className="professional-card" key={barber.id}><div className={`professional-image tone-${index % 3}`}>{barber.photoUrl ? <img src={safeSiteAsset(barber.photoUrl, '')} alt={`Foto de ${barber.name}`} loading="lazy" /> : <span className="professional-initials">{barber.initials}</span>}<span className="professional-index">BARBER · {String(index + 1).padStart(2, '0')}</span></div><div className="professional-copy"><h3>{barber.name}</h3><p>{barber.title}{barber.experienceLabel ? ` · ${barber.experienceLabel}` : ''}</p>{barber.bio && <p className="professional-bio">{barber.bio}</p>}{barber.specialties?.length > 0 && <small className="professional-specialties">{barber.specialties.join(' · ')}</small>}<Link to={`/agendar?profissional=${encodeURIComponent(barber.id)}`} className="text-link">Ver horários <ArrowRight size={15} /></Link></div></article>)}</div> : <div className="empty-catalog"><h3>Equipe em atualização</h3><p>Os perfis reais ainda precisam ser cadastrados no Supabase. Não exibimos nomes, fotos ou credenciais de demonstração.</p></div>}
    </section>}
  </>;
}
