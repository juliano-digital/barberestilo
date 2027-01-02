import { ArrowRight, ArrowUpRight, MapPin, Scissors } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import PageMeta from '../components/PageMeta';
import ContactBrandIcon from '../components/ContactBrandIcon';
import SiteAction, { safeSiteAsset } from '../components/SiteAction';
import { facebookProfileUrl, googleMapsUrl, instagramUrl, whatsappUrl } from '../lib/business';
import { loadPublicSettings } from '../lib/agenda';
import { isSupabaseConfigured } from '../lib/supabase';
import { contactLabels, isSiteSectionVisible, sectionContent, siteSectionStyle, useSiteSections } from '../lib/site-content';

const weekdayNames: Record<string, string> = { '1': 'Segunda', '2': 'Terça', '3': 'Quarta', '4': 'Quinta', '5': 'Sexta', '6': 'Sábado', '7': 'Domingo' };

export default function ContactPage() {
  const publicSettings = useQuery({ queryKey: ['business-settings'], queryFn: loadPublicSettings, enabled: isSupabaseConfigured, retry: false });
  const site = useSiteSections();
  const settings = publicSettings.data;
  const hero = sectionContent(site.data, 'contact.hero');
  const intro = sectionContent(site.data, 'contact.intro');
  const hoursContent = sectionContent(site.data, 'contact.hours');
  const labels = contactLabels(intro);

  const whatsappPhone = settings?.whatsappPhone?.trim() || '';
  const street = settings?.street ?? settings?.address ?? '';
  const neighborhood = settings?.neighborhood || '';
  const city = settings?.city || '';
  const instagramName = settings?.instagramName?.trim() || '';
  const facebookName = settings?.facebookName?.trim() || '';
  const whatsapp = whatsappUrl(whatsappPhone);
  const instagram = instagramUrl(settings?.instagramUrl || '');
  const facebook = facebookProfileUrl(settings?.facebookUrl || '');
  const map = googleMapsUrl(settings?.googleMapsUrl || '');
  const locationDetails = [neighborhood, city].filter(Boolean).join(', ');
  const hasAddress = Boolean(street || locationDetails || map);
  const hasContact = Boolean(whatsapp || (instagram && instagramName) || (facebook && facebookName) || hasAddress);
  const hours = Object.entries(settings?.openingHours || {}).sort(([a], [b]) => Number(a) - Number(b));
  const introImage = safeSiteAsset(intro.image_url, '');
  const heroImage = safeSiteAsset(hero.image_url, '');

  return <>
    <PageMeta title={hero.meta_title || 'Contato'} description={hero.meta_description || 'Consulte os canais de contato configurados para a Barberestilo.'} />
    {isSiteSectionVisible(site.data, 'contact.hero') && <section className="page-hero page-hero-contact cms-editable" style={{ ...siteSectionStyle(hero), ...(heroImage ? { backgroundImage: `linear-gradient(107deg, var(--cms-background-color, #151411) 35%, color-mix(in srgb, var(--cms-background-color, #141310) 84%, transparent)), url("${heroImage}")` } : {}) }}><p className="eyebrow"><span /> {hero.eyebrow}</p><h1>{hero.title}<br /><em>{hero.highlight}</em></h1>{hero.subtitle && <p>{hero.subtitle}</p>}</section>}
    {isSiteSectionVisible(site.data, 'contact.intro') && <section className="contact-section section-wrap cms-editable" style={siteSectionStyle(intro)}><div className="contact-copy"><p className="eyebrow dark-eyebrow">{intro.eyebrow}</p><h2>{intro.title}</h2>{intro.subtitle && <p>{intro.subtitle}</p>}{introImage && <img className="contact-logo-image" src={introImage} alt={intro.image_alt || 'Imagem da apresentação de contato'} loading="lazy" />}</div><div className="contact-options">
      {whatsapp && <a className="contact-option" href={whatsapp} target="_blank" rel="noreferrer"><span><ContactBrandIcon brand="whatsapp" /></span><div><small>{labels.whatsappTitle}</small><strong>{whatsappPhone}</strong><em>{labels.whatsappAction}</em></div><ArrowUpRight size={17} /></a>}
      {instagram && instagramName && <a className="contact-option" href={instagram} target="_blank" rel="noreferrer"><span><ContactBrandIcon brand="instagram" /></span><div><strong>{instagramName}</strong></div><ArrowUpRight size={17} /></a>}
      {facebook && facebookName && <a className="contact-option" href={facebook} target="_blank" rel="noreferrer"><span><ContactBrandIcon brand="facebook" /></span><div><strong>{facebookName}</strong></div><ArrowUpRight size={17} /></a>}
      {hasAddress && <>{map ? <a className="contact-option" href={map} target="_blank" rel="noreferrer"><span><MapPin size={19} /></span><div><small>{labels.addressTitle}</small><strong>{street || locationDetails || labels.addressTitle}</strong>{street && locationDetails && <em>{locationDetails}</em>}{!street && <em>{labels.addressAction}</em>}</div><ArrowUpRight size={17} /></a> : <div className="contact-option"><span><MapPin size={19} /></span><div><small>{labels.addressTitle}</small><strong>{street || locationDetails}</strong>{street && locationDetails && <em>{locationDetails}</em>}</div></div>}</>}
      {!hasContact && <div className="contact-empty"><span><Scissors size={22} /></span><h3>{labels.emptyTitle}</h3><p>{labels.emptyBody}</p><SiteAction className="text-link dark-link" to="/admin">{labels.emptyAction} <ArrowRight size={15} /></SiteAction></div>}
    </div></section>}
    {isSiteSectionVisible(site.data, 'contact.hours') && <div className="contact-hours section-wrap cms-editable" style={siteSectionStyle(hoursContent)}><span className="contact-hours-icon"><MapPin size={17} /></span>{hours.length ? <div className="contact-hour-list" aria-label="Horários de funcionamento">{hours.map(([day, value]) => <p key={day}><strong>{weekdayNames[day] || `Dia ${day}`}</strong>{value.closed ? 'Fechado' : `${value.open || ''}–${value.close || ''}`}</p>)}</div> : <p>{hoursContent.subtitle || 'Os horários serão exibidos após o responsável cadastrar o expediente oficial.'}</p>}</div>}
  </>;
}
