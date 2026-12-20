import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AtSign, Menu, Scissors, X } from 'lucide-react';
import { businessConfig, instagramUrl, phoneUrl, whatsappUrl } from '../lib/business';
import { loadPublicSettings } from '../lib/agenda';
import { isSupabaseConfigured } from '../lib/supabase';
import { sectionContent, useSiteSections } from '../lib/site-content';
import SiteAction, { safeSiteAsset } from './SiteAction';
const navigation = [
  { to: '/', label: 'Início', end: true }, { to: '/servicos', label: 'Serviços' },
  { to: '/profissionais', label: 'Profissionais' }, { to: '/sobre', label: 'A Barberestilo' }, { to: '/contato', label: 'Contato' },
];
export default function SiteLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const publicSettings = useQuery({ queryKey: ['business-settings'], queryFn: loadPublicSettings, enabled: isSupabaseConfigured, retry: false });
  const site = useSiteSections();
  const header = sectionContent(site.data, 'layout.header');
  const footer = sectionContent(site.data, 'layout.footer');
  const settings = publicSettings.data;
  const businessName = settings?.businessName || header.title || businessConfig.name;
  const phone = settings?.phone || businessConfig.phone;
  const address = settings?.address || businessConfig.address;
  const city = settings?.city || businessConfig.city;
  const instagramHandle = settings?.instagram || businessConfig.instagram;
  const logoUrl = settings?.logoUrl ? safeSiteAsset(settings.logoUrl, '') : '';
  const tagline = settings?.brandTagline || header.eyebrow || 'BARBEARIA · ESTILO COM INTENÇÃO';
  const whatsapp = whatsappUrl(phone);
  const telephone = phoneUrl(phone);
  const instagram = instagramUrl(instagramHandle);
  return <div className="site-shell">
    <a className="skip-link" href="#main-content">Pular para o conteúdo</a>
    <div className="announcement-bar"><span>{businessName.toUpperCase()}</span><span>{header.subtitle || 'Seu próximo corte começa com uma boa escolha.'}</span></div>
    <header className="site-header">
      <Link className="brand-lockup" to="/" aria-label={`${businessName}, página inicial`} onClick={() => setMenuOpen(false)}>
        {logoUrl ? <img className="brand-logo-image" src={logoUrl} alt={`Logotipo ${businessName}`} /> : <span className="brand-symbol"><Scissors size={21} strokeWidth={1.7} /></span>}
        <span className="brand-wordmark">{businessName}<small>{tagline}</small></span>
      </Link>
      <button className="mobile-menu-toggle" type="button" aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'} aria-expanded={menuOpen} aria-controls="primary-navigation" onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <X size={22} /> : <Menu size={22} />}</button>
      <nav id="primary-navigation" className={`primary-navigation${menuOpen ? ' is-open' : ''}`} aria-label="Navegação principal">
        {navigation.map(({ to, label, end }) => <NavLink key={to} to={to} end={end} onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>{label}</NavLink>)}
      </nav>
      <SiteAction className="header-cta" to={header.cta_url || '/agendar'} fallback="/agendar">{header.cta_label || 'Agendar horário'} <span aria-hidden="true">↗</span></SiteAction>
    </header>
    <main id="main-content"><Outlet /></main>
    <footer className="site-footer">
      <div className="footer-top">
        <div className="footer-brand-block"><Link className="brand-lockup footer-lockup" to="/">{logoUrl ? <img className="brand-logo-image" src={logoUrl} alt={`Logotipo ${businessName}`} /> : <span className="brand-symbol"><Scissors size={20} strokeWidth={1.7} /></span>}<span className="brand-wordmark">{businessName}<small>{tagline}</small></span></Link><p>{footer.body || 'Um espaço para cuidar do seu visual com atenção aos detalhes.'}</p></div>
        <div className="footer-column"><h2>Explore</h2><Link to="/servicos">Serviços</Link><Link to="/profissionais">Profissionais</Link><Link to="/sobre">A Barberestilo</Link><Link to="/contato">Contato</Link></div>
        <div className="footer-column"><h2>Agendamento</h2><Link to="/agendar">Reservar horário</Link><Link to="/admin">Área administrativa</Link>{whatsapp ? <a href={whatsapp} target="_blank" rel="noreferrer">Falar pelo WhatsApp</a> : telephone ? <a href={telephone}>Ligar para a Barberestilo</a> : <span className="footer-muted">Telefone a configurar</span>}</div>
        <div className="footer-column footer-contact"><h2>Encontre a gente</h2>{address ? <p>{address}{city ? `, ${city}` : ''}</p> : <p>Endereço ainda não informado.</p>}{instagram ? <a href={instagram} target="_blank" rel="noreferrer"><AtSign size={15} /> @{instagramHandle.replace(/^@/, '')}</a> : <span className="footer-muted">Instagram a configurar</span>}</div>
      </div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} {businessName}</span><div><Link to="/privacidade">Privacidade</Link><Link to="/termos">Termos</Link></div><span className="footer-note">Conteúdo e contatos sujeitos à configuração do estabelecimento.</span></div>
    </footer>
  </div>;
}
