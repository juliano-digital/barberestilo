import { ArrowRight, ArrowUpRight, AtSign, MapPin, Phone, Scissors } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import PageMeta from '../components/PageMeta';
import SiteAction, { safeSiteAsset } from '../components/SiteAction';
import { businessConfig, instagramUrl, phoneUrl, whatsappUrl } from '../lib/business';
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
  const phone = settings?.phone || businessConfig.phone;
  const address = settings?.address || businessConfig.address;
  const city = settings?.city || businessConfig.city;
  const instagramHandle = settings?.instagram || businessConfig.instagram;
  const whatsapp = whatsappUrl(phone);
  const telephone = phoneUrl(phone);
  const instagram = instagramUrl(instagramHandle);
  const hasContact = Boolean(telephone || address || instagram);
  const hours = Object.entries(settings?.openingHours || {}).sort(([a], [b]) => Number(a) - Number(b));
  const heroImage = safeSiteAsset(hero.image_url, '');
  return <>
    <PageMeta title={hero.meta_title || 'Contato'} description={hero.meta_description || 'Consulte os canais de contato configurados para a Barberestilo.'} />
    {isSiteSectionVisible(site.data, 'contact.hero') && <section className="page-hero page-hero-contact cms-editable" style={{ ...siteSectionStyle(hero), ...(heroImage ? { backgroundImage: `linear-gradient(107deg, var(--cms-background-color, #151411) 35%, color-mix(in srgb, var(--cms-background-color, #141310) 84%, transparent)), url("${heroImage}")` } : {}) }}><p className="eyebrow"><span /> {hero.eyebrow}</p><h1>{hero.title}<br /><em>{hero.highlight}</em></h1>{hero.subtitle && <p>{hero.subtitle}</p>}</section>}
    {isSiteSectionVisible(site.data, 'contact.intro') && <section className="contact-section section-wrap cms-editable" style={siteSectionStyle(intro)}><div className="contact-copy"><p className="eyebrow dark-eyebrow">{intro.eyebrow}</p><h2>{intro.title}</h2>{intro.subtitle && <p>{intro.subtitle}</p>}</div><div className="contact-options">{telephone && <a className="contact-option" href={telephone}><span><Phone size={19} /></span><div><small>{whatsapp ? labels.phoneTitle : labels.phoneOnlyTitle}</small><strong>{phone}</strong><em>{labels.phoneAction}</em></div><ArrowUpRight size={17} /></a>}{whatsapp && <a className="contact-option" href={whatsapp} target="_blank" rel="noreferrer"><span><Phone size={19} /></span><div><small>{labels.whatsappTitle}</small><strong>{phone}</strong><em>{labels.whatsappAction}</em></div><ArrowUpRight size={17} /></a>}{instagram && <a className="contact-option" href={instagram} target="_blank" rel="noreferrer"><span><AtSign size={19} /></span><div><small>{labels.instagramTitle}</small><strong>@{instagramHandle.replace(/^@/, '')}</strong><em>{labels.instagramAction}</em></div><ArrowUpRight size={17} /></a>}{address && <div className="contact-option"><span><MapPin size={19} /></span><div><small>{labels.addressTitle}</small><strong>{address}</strong><em>{city || labels.cityFallback}</em></div></div>}{!hasContact && <div className="contact-empty"><span><Scissors size={22} /></span><h3>{labels.emptyTitle}</h3><p>{labels.emptyBody}</p><SiteAction className="text-link dark-link" to="/admin">{labels.emptyAction} <ArrowRight size={15} /></SiteAction></div>}</div></section>}
    {isSiteSectionVisible(site.data, 'contact.hours') && <div className="contact-hours section-wrap cms-editable" style={siteSectionStyle(hoursContent)}><span className="contact-hours-icon"><MapPin size={17} /></span>{hours.length ? <div className="contact-hour-list" aria-label="Horários de funcionamento">{hours.map(([day, value]) => <p key={day}><strong>{weekdayNames[day] || `Dia ${day}`}</strong>{value.closed ? 'Fechado' : `${value.open || ''}–${value.close || ''}`}</p>)}</div> : <p>{hoursContent.subtitle || 'Os horários serão exibidos após o responsável cadastrar o expediente oficial.'}</p>}</div>}
  </>;
}
