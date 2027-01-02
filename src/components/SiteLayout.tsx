import { Link, NavLink, Outlet } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AtSign, CalendarDays, House, Info, MapPin, Phone, Scissors, UsersRound } from 'lucide-react';
import type { ComponentType } from 'react';
import { businessConfig, instagramUrl, normalizeInstagramHandle, phoneUrl, whatsappUrl } from '../lib/business';
import { loadPublicSettings } from '../lib/agenda';
import { isSupabaseConfigured } from '../lib/supabase';
import { footerSettings, sectionContent, siteNavigationItems, siteNavigationStyle, siteSectionStyle, useSiteSections, type SiteNavigationItem } from '../lib/site-content';
import { safeSiteHref, safeSiteAsset } from './SiteAction';
import SiteAction from './SiteAction';

const navIcons: Record<string, ComponentType<{ className?: string; size?: number; strokeWidth?: number; 'aria-hidden'?: boolean }>> = {
  House, Scissors, UsersRound, Info, Phone, CalendarDays, MapPin, AtSign,
};

function NavigationLink({ item }: { item: SiteNavigationItem }) {
  const Icon = navIcons[item.icon] || House;
  const href = safeSiteHref(item.href, '/');
  const visibility = `${item.showDesktop ? 'nav-show-desktop' : ''} ${item.showMobile ? 'nav-show-mobile' : ''}`.trim();
  const label = <><Icon className="nav-link-icon" size={19} strokeWidth={1.9} aria-hidden={true} /><span className="nav-label-desktop">{item.desktopLabel}</span><span className="nav-label-mobile">{item.mobileLabel || item.desktopLabel}</span></>;
  if (/^https?:\/\//i.test(href)) return <a className={`nav-link ${visibility}`} href={href} target="_blank" rel="noreferrer">{label}</a>;
  return <NavLink to={href} end={href === '/'} className={({ isActive }) => `nav-link ${visibility}${isActive ? ' active' : ''}`}>{label}</NavLink>;
}

function FooterLink({ href, children }: { href: string; children: string }) {
  const safeHref = safeSiteHref(href, '/');
  if (/^https?:\/\//i.test(safeHref)) return <a href={safeHref} target="_blank" rel="noreferrer">{children}</a>;
  return <Link to={safeHref}>{children}</Link>;
}

export default function SiteLayout() {
  const publicSettings = useQuery({ queryKey: ['business-settings'], queryFn: loadPublicSettings, enabled: isSupabaseConfigured, retry: false });
  const site = useSiteSections();
  const header = sectionContent(site.data, 'layout.header');
  const navigationSection = sectionContent(site.data, 'layout.navigation');
  const footerSection = sectionContent(site.data, 'layout.footer');
  const footer = footerSettings(footerSection);
  const settings = publicSettings.data;
  const businessName = settings?.businessName || header.title || businessConfig.name;
  const phone = settings?.phone || businessConfig.phone;
  const whatsappPhone = settings?.whatsappPhone === undefined ? phone : settings.whatsappPhone || '';
  const address = settings?.street ?? settings?.address ?? businessConfig.address;
  const city = settings?.city || businessConfig.city;
  const instagramHandle = settings?.instagram || businessConfig.instagram;
  const instagramName = normalizeInstagramHandle(instagramHandle);
  const whatsapp = whatsappUrl(whatsappPhone);
  const telephone = phoneUrl(phone);
  const instagram = instagramUrl(instagramHandle);
  const navigation = siteNavigationItems(navigationSection).filter((item) => item.showDesktop || item.showMobile);
  const logoUrl = safeSiteAsset(settings?.logoUrl || '', `${import.meta.env.BASE_URL}barber-logo.png`);
  const copyright = footer.copyrightText.replaceAll('{year}', String(new Date().getFullYear())).replaceAll('{businessName}', businessName);
  const navigationDesign = siteNavigationStyle(navigationSection);
  return <div className="site-shell">
    <a className="skip-link" href="#main-content">Pular para o conteúdo</a>
    <div className="announcement-bar cms-editable" style={siteSectionStyle(header)}><span>{businessName.toUpperCase()}</span><span>{header.subtitle || settings?.brandTagline || 'Seu próximo corte começa com uma boa escolha.'}</span></div>
    <header className="site-header cms-editable" style={siteSectionStyle(header)}>
      <Link className="brand-lockup" to="/" aria-label={`${businessName}, página inicial`}>
        <img className="brand-logo-image" src={logoUrl} alt={`Logo de ${businessName}`} />
      </Link>
      <nav id="primary-navigation" className="primary-navigation cms-nav-style" style={navigationDesign} aria-label="Navegação principal">
        {navigation.map((item) => <NavigationLink key={item.id} item={item} />)}
      </nav>
      <SiteAction className="header-cta" to={header.cta_url || '/agendar'} fallback="/agendar">{header.cta_label || 'Agendar horário'} <span aria-hidden="true">↗</span></SiteAction>
    </header>
    <main id="main-content"><Outlet /></main>
    <footer className="site-footer cms-editable" style={siteSectionStyle(footerSection)}>
      <div className="footer-top">
        <div className="footer-brand-block"><Link className="brand-lockup footer-lockup" to="/" aria-label={`${businessName}, página inicial`}><img className="brand-logo-image" src={logoUrl} alt={`Logo de ${businessName}`} /></Link><p>{footerSection.body || 'Um espaço para cuidar do seu visual com atenção aos detalhes.'}</p></div>
        {footer.columns.map((column) => <div className="footer-column" key={column.id}><h2>{column.heading}</h2>{column.links.map((item, index) => <FooterLink key={`${column.id}-${index}`} href={item.href}>{item.label}</FooterLink>)}</div>)}
        <div className="footer-column footer-contact"><h2>{footer.contactHeading}</h2>{address ? <p>{address}{city ? `, ${city}` : ''}</p> : <p>{footer.missingAddress}</p>}{instagram ? <a href={instagram} target="_blank" rel="noreferrer"><AtSign size={15} /> @{instagramName}</a> : <span className="footer-muted">{footer.instagramFallback}</span>}{whatsapp ? <a href={whatsapp} target="_blank" rel="noreferrer"><Phone size={14} /> {footer.whatsappLabel}</a> : telephone ? <a href={telephone}><Phone size={14} /> {footer.phoneLabel}</a> : <span className="footer-muted">{footer.missingPhone}</span>}</div>
      </div>
      <div className="footer-bottom"><span>{copyright}</span><div><Link to="/privacidade">{footer.privacyLabel}</Link><Link to="/termos">{footer.termsLabel}</Link></div></div>
    </footer>
  </div>;
}
