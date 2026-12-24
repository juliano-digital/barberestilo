import { useLocation } from 'react-router-dom';
import PageMeta from '../components/PageMeta';
import { isSiteSectionVisible, sectionContent, siteSectionStyle, useSiteSections } from '../lib/site-content';
export default function LegalPage() {
  const { pathname } = useLocation();
  const privacy = pathname === '/privacidade';
  const site = useSiteSections();
  const hero = sectionContent(site.data, privacy ? 'privacy.hero' : 'terms.hero');
  const keys = privacy ? ['privacy.data', 'privacy.access', 'privacy.pending'] : ['terms.booking', 'terms.rules', 'terms.business'];
  const sections = keys.map((key) => sectionContent(site.data, key));
  return <>
    <PageMeta title={hero.meta_title || (privacy ? 'Privacidade' : 'Termos de uso')} description={hero.meta_description || (privacy ? 'Informações sobre dados usados no agendamento.' : 'Informações sobre o uso da agenda online.')} />
    {isSiteSectionVisible(site.data, privacy ? 'privacy.hero' : 'terms.hero') && <section className="page-hero page-hero-legal cms-editable" style={siteSectionStyle(hero)}><p className="eyebrow"><span /> {hero.eyebrow}</p><h1>{hero.title}<br /><em>{hero.highlight}</em></h1>{hero.subtitle && <p>{hero.subtitle}</p>}</section>}
    <article className="legal-content section-wrap">{keys.map((key, index) => isSiteSectionVisible(site.data, key) && <section className="legal-copy-section cms-editable" style={siteSectionStyle(sections[index])} key={key}><h2>{sections[index].title}</h2><p>{sections[index].body}</p></section>)}</article>
  </>;
}
