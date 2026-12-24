import { ArrowRight, Scissors, Sparkles } from 'lucide-react';
import PageMeta from '../components/PageMeta';
import SiteAction, { safeSiteAsset } from '../components/SiteAction';
import { isSiteSectionVisible, sectionContent, siteSectionStyle, useSiteSections } from '../lib/site-content';
export default function AboutPage() {
  const site = useSiteSections();
  const hero = sectionContent(site.data, 'about.hero');
  const story = sectionContent(site.data, 'about.story');
  const note = sectionContent(site.data, 'about.note');
  const heroImage = safeSiteAsset(hero.image_url, '/images/barbershop-interior.jpg');
  return <>
    <PageMeta title={hero.meta_title || 'A Barberestilo'} description={hero.meta_description || 'Conheça a proposta da Barberestilo.'} />
    {isSiteSectionVisible(site.data, 'about.hero') && <section className="page-hero page-hero-about cms-editable" style={{ ...siteSectionStyle(hero), backgroundImage: `linear-gradient(100deg, var(--cms-background-color, #141310) 38%, color-mix(in srgb, var(--cms-background-color, #12110e) 80%, transparent)), url("${heroImage}")` }}><p className="eyebrow"><span /> {hero.eyebrow}</p><h1>{hero.title}<br /><em>{hero.highlight}</em></h1><p>{hero.subtitle}</p>{hero.cta_label && <SiteAction className="button button-gold" to={hero.cta_url} fallback="/agendar">{hero.cta_label} <ArrowRight size={17} /></SiteAction>}</section>}
    {isSiteSectionVisible(site.data, 'about.story') && <section className="about-story section-wrap cms-editable" style={siteSectionStyle(story)}><div className="about-story-image"><img src={safeSiteAsset(story.image_url, '/images/barber-cut.jpg')} alt={story.image_alt || 'Fotografia ilustrativa de barbearia.'} loading="lazy" /></div><div className="about-story-copy"><p className="eyebrow dark-eyebrow">{story.eyebrow}</p><h2>{story.title}<br /><em>{story.highlight}</em></h2><p>{story.subtitle}</p><div className="about-values">{story.secondary_title && <div><Scissors size={18} /><span><strong>{story.secondary_title}</strong><small>{story.secondary_body}</small></span></div>}{story.tertiary_title && <div><Sparkles size={18} /><span><strong>{story.tertiary_title}</strong><small>{story.tertiary_body}</small></span></div>}</div></div></section>}
    {isSiteSectionVisible(site.data, 'about.note') && <section className="setup-note section-wrap cms-editable" style={siteSectionStyle(note)}><div><p className="eyebrow dark-eyebrow">{note.eyebrow}</p><h2>{note.title}<br /><em>{note.highlight}</em></h2>{note.subtitle && <p>{note.subtitle}</p>}</div>{note.cta_label && <SiteAction className="outline-link" to={note.cta_url} fallback="/contato">{note.cta_label} <ArrowRight size={16} /></SiteAction>}</section>}
  </>;
}
