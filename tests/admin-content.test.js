import { describe, expect, it } from 'vitest';
import { safeSiteAsset, safeSiteHref } from '../src/components/SiteAction.tsx';
import { formatMinuteInput, parseLineList, parseMinuteInput, slugify } from '../src/lib/admin.ts';
import { facebookProfileUrl, googleMapsUrl, instagramUrl, isValidInstagramHandle, normalizeInstagramHandle } from '../src/lib/business.ts';
import { contactLabels, defaultSiteSections, siteNavigationItems, siteNavigationStyle, siteSectionStyle } from '../src/lib/site-content.ts';

describe('conteúdo configurável e utilitários administrativos', () => {
  it('não fornece rótulos padrão de Instagram/Facebook, mesmo com valores antigos no CMS', () => {
    const labels = contactLabels({
      ...defaultSiteSections['contact.intro'],
      settings: { labels: { instagramTitle: 'INSTAGRAM', facebookTitle: 'FACEBOOK', instagramAction: 'Visitar perfil', facebookAction: 'Visitar página' } },
    });
    expect(labels).not.toHaveProperty('instagramTitle');
    expect(labels).not.toHaveProperty('facebookTitle');
    expect(labels).not.toHaveProperty('instagramAction');
    expect(labels).not.toHaveProperty('facebookAction');
  });

  it('aceita caminhos internos e URLs web para destinos do site', () => {
    expect(safeSiteHref('/agendar?servico=corte')).toBe('/agendar?servico=corte');
    expect(safeSiteHref('https://example.com/reservar')).toBe('https://example.com/reservar');
    expect(safeSiteHref('javascript:alert(1)', '/agendar')).toBe('/agendar');
    expect(safeSiteHref('//example.com', '/')).toBe('/');
    expect(safeSiteHref('mailto:oi@example.com', '/contato')).toBe('/contato');
  });

  it('aceita imagens relativas e HTTPS, usando fallback para esquema inválido', () => {
    expect(safeSiteAsset('/images/logo.webp', '/fallback.webp')).toBe('/images/logo.webp');
    expect(safeSiteAsset('https://cdn.example.com/logo.webp', '/fallback.webp')).toBe('https://cdn.example.com/logo.webp');
    expect(safeSiteAsset('javascript:alert(1)', '/fallback.webp')).toBe('/fallback.webp');
  });

  it('normaliza o usuário do Instagram e só gera link para identificadores válidos', () => {
    expect(normalizeInstagramHandle('  @barber.estilo  ')).toBe('barber.estilo');
    expect(isValidInstagramHandle('barber.estilo')).toBe(true);
    expect(isValidInstagramHandle('perfil com espaço')).toBe(false);
    expect(instagramUrl('@barber.estilo')).toBe('https://www.instagram.com/barber.estilo/');
    expect(instagramUrl('https://instagram.com/barber.estilo/')).toBe('https://www.instagram.com/barber.estilo/');
    expect(instagramUrl('https://instagram.com.evil/barber.estilo')).toBeNull();
    expect(instagramUrl('perfil com espaço')).toBeNull();
  });

  it('aceita páginas do Facebook e links do Google Maps apenas nos domínios válidos', () => {
    expect(facebookProfileUrl('barberestilo')).toBe('https://www.facebook.com/barberestilo/');
    expect(facebookProfileUrl('https://m.facebook.com/barberestilo')).toBe('https://www.facebook.com/barberestilo');
    expect(facebookProfileUrl('https://facebook.com.evil/barberestilo')).toBeNull();
    expect(googleMapsUrl('https://maps.app.goo.gl/abc123')).toBe('https://maps.app.goo.gl/abc123');
    expect(googleMapsUrl('https://www.google.com/maps/place/Barberestilo')).toBe('https://www.google.com/maps/place/Barberestilo');
    expect(googleMapsUrl('https://www.google.com/search?q=barbearia')).toBeNull();
    expect(googleMapsUrl('https://maps-google.evil/abc')).toBeNull();
  });

  it('converte expediente de/para minutos e trata 24:00 como fim do dia', () => {
    expect(parseMinuteInput('09:30')).toBe(570);
    expect(parseMinuteInput('24:00')).toBe(1440);
    expect(parseMinuteInput('24:01')).toBeNull();
    expect(parseMinuteInput('9:30')).toBeNull();
    expect(formatMinuteInput(1440)).toBe('24:00');
  });

  it('gera identificadores e listas sem entradas vazias', () => {
    expect(slugify('Corte Clássico')).toBe('corte-classico');
    expect(parseLineList(' Fade\n\nBarba  \n')).toEqual(['Fade', 'Barba']);
  });

  it('converte opções visuais seguras em propriedades CSS aplicadas ao bloco', () => {
    const style = siteSectionStyle({
      section_key: 'home.hero', page_key: 'home', label: 'Início', eyebrow: '', title: '', highlight: '', subtitle: '',
      body: '', secondary_title: '', secondary_body: '', tertiary_title: '', tertiary_body: '', image_url: '', image_alt: '',
      cta_label: '', cta_url: '', secondary_cta_label: '', secondary_cta_url: '', meta_title: '', meta_description: '',
      sort_order: 0, is_published: true, settings: {},
      design: { backgroundColor: '#121212', textColor: '#eeeeee', bodyFontFamily: 'Georgia, serif', bodyFontSize: 15, bodyFontWeight: 700, headingFontSize: 52 },
    });
    expect(style).toMatchObject({ backgroundColor: '#121212', color: '#eeeeee', fontFamily: 'Georgia, serif', fontSize: '15px', fontWeight: '700' });
    expect(style['--cms-heading-size']).toBe('52px');
  });

  it('mantém ordenação, rótulos e visibilidade por breakpoint na navegação', () => {
    const section = {
      section_key: 'layout.navigation', page_key: 'layout', label: 'Navegação', eyebrow: '', title: '', highlight: '', subtitle: '',
      body: '', secondary_title: '', secondary_body: '', tertiary_title: '', tertiary_body: '', image_url: '', image_alt: '',
      cta_label: '', cta_url: '', secondary_cta_label: '', secondary_cta_url: '', meta_title: '', meta_description: '',
      sort_order: 0, is_published: true, settings: { items: [
        { id: 'contact', desktopLabel: 'Contato', mobileLabel: 'Fale', href: '/contato', icon: 'Phone', showDesktop: false, showMobile: true, sortOrder: 20 },
        { id: 'home', desktopLabel: 'Início', mobileLabel: 'Home', href: '/', icon: 'House', showDesktop: true, showMobile: false, sortOrder: 10 },
      ] }, design: { desktop: { textColor: '#eeeeee' }, mobile: { backgroundColor: '#111111', bodyFontSize: 13 } },
    };
    expect(siteNavigationItems(section).map(({ id, sortOrder }) => [id, sortOrder])).toEqual([['home', 10], ['contact', 20]]);
    expect(siteNavigationItems(section).map(({ showDesktop, showMobile }) => [showDesktop, showMobile])).toEqual([[true, false], [false, true]]);
    expect(siteNavigationStyle(section)).toMatchObject({ '--nav-desktop-text': '#eeeeee', '--nav-mobile-background': '#111111', '--nav-mobile-body-size': '13px' });
  });
});
