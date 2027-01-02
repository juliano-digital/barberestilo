const env = import.meta.env;

export const businessConfig = {
  name: env.VITE_BUSINESS_NAME?.trim() || 'Barberestilo',
  phone: env.VITE_BUSINESS_PHONE?.trim() || '',
  address: env.VITE_BUSINESS_ADDRESS?.trim() || '',
  city: env.VITE_BUSINESS_CITY?.trim() || '',
  instagram: env.VITE_BUSINESS_INSTAGRAM?.trim() || '',
} as const;

function digitsOnly(value: string): string {
  return value.replace(/\D/g, '');
}

export function whatsappUrl(phone = businessConfig.phone): string | null {
  const digits = digitsOnly(phone);
  const international = /^55\d{10,11}$/.test(digits) ? digits : /^\d{10,11}$/.test(digits) ? `55${digits}` : '';
  return international ? `https://wa.me/${international}` : null;
}

export function phoneUrl(phone = businessConfig.phone): string | null {
  const digits = digitsOnly(phone);
  if (digits.length < 10 || digits.length > 13) return null;
  return `tel:${digits}`;
}

const instagramHosts = new Set(['instagram.com', 'www.instagram.com']);

function trustedHttpUrl(value: string, allowedHosts: Set<string>): URL | null {
  const raw = value.trim();
  if (!raw) return null;
  const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(candidate);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || !allowedHosts.has(url.hostname.toLowerCase())) return null;
    url.protocol = 'https:';
    return url;
  } catch {
    return null;
  }
}

const whatsappHosts = new Set(['wa.me', 'api.whatsapp.com', 'whatsapp.com', 'www.whatsapp.com', 'chat.whatsapp.com']);

export function whatsappDestinationUrl(value: string): string | null {
  const url = trustedHttpUrl(value, whatsappHosts);
  if (!url) return null;
  const host = url.hostname.toLowerCase();
  if (host === 'wa.me') {
    const segments = url.pathname.split('/').filter(Boolean);
    if (segments.length !== 1 || !/^\d{10,15}$/.test(segments[0])) return null;
  }
  if (host === 'api.whatsapp.com') {
    const path = url.pathname.replace(/\/$/, '');
    if (path !== '/send' || !/^\d{10,15}$/.test(url.searchParams.get('phone') || '')) return null;
  }
  if (['whatsapp.com', 'www.whatsapp.com', 'chat.whatsapp.com'].includes(host) && (!url.pathname || url.pathname === '/')) return null;
  return url.toString();
}

export function normalizeInstagramHandle(value: string): string {
  const raw = value.trim();
  if (!raw) return '';
  if (/^(?:https?:\/\/)?(?:www\.)?instagram\.com\//i.test(raw)) {
    const url = trustedHttpUrl(raw, instagramHosts);
    if (!url) return '';
    return url.pathname.split('/').filter(Boolean)[0] || '';
  }
  return raw.replace(/^@/, '');
}

export function isValidInstagramHandle(value: string): boolean {
  const handle = normalizeInstagramHandle(value);
  return /^[a-zA-Z0-9._]{1,30}$/.test(handle);
}

export function instagramUrl(value = businessConfig.instagram): string | null {
  const handle = normalizeInstagramHandle(value);
  if (!/^[a-zA-Z0-9._]{1,30}$/.test(handle)) return null;
  return `https://www.instagram.com/${handle}/`;
}

const facebookHosts = new Set(['facebook.com', 'www.facebook.com', 'm.facebook.com']);

export function facebookProfileUrl(value: string): string | null {
  const raw = value.trim();
  if (!raw) return null;
  const looksLikeUrl = /^https?:\/\//i.test(raw) || /^(?:www\.)?(?:m\.)?facebook\.com\//i.test(raw);
  if (!looksLikeUrl) {
    const handle = raw.replace(/^@/, '');
    return /^[a-zA-Z0-9.]{1,100}$/.test(handle) ? `https://www.facebook.com/${handle}/` : null;
  }
  const url = trustedHttpUrl(raw, facebookHosts);
  if (!url || url.pathname === '/') return null;
  const query = url.pathname.toLowerCase() === '/profile.php' && url.searchParams.has('id')
    ? `?id=${encodeURIComponent(url.searchParams.get('id') || '')}`
    : '';
  return `https://www.facebook.com${url.pathname}${query}`;
}

const googleMapsHosts = new Set(['maps.app.goo.gl', 'goo.gl', 'google.com', 'www.google.com', 'maps.google.com']);

export function googleMapsUrl(value: string): string | null {
  const raw = value.trim();
  if (!raw) return null;
  const url = trustedHttpUrl(raw, googleMapsHosts);
  if (!url) return null;
  const host = url.hostname.toLowerCase();
  if ((host === 'google.com' || host === 'www.google.com') && !url.pathname.toLowerCase().startsWith('/maps')) return null;
  if (host === 'goo.gl' && !url.pathname.toLowerCase().startsWith('/maps')) return null;
  if (!url.pathname || url.pathname === '/') return null;
  return url.toString();
}
