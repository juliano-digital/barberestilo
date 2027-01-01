const env = import.meta.env;

export const businessConfig = {
  name: env.VITE_BUSINESS_NAME?.trim() || 'Barberestilo',
  phone: env.VITE_BUSINESS_PHONE?.trim() || '',
  address: env.VITE_BUSINESS_ADDRESS?.trim() || '',
  city: env.VITE_BUSINESS_CITY?.trim() || '',
  instagram: env.VITE_BUSINESS_INSTAGRAM?.trim() || '',
} as const;

export function whatsappUrl(phone = businessConfig.phone): string | null {
  const digits = phone.replace(/\D/g, '');
  if (!/^55\d{10,11}$/.test(digits)) return null;
  return `https://wa.me/${digits}`;
}

export function phoneUrl(phone = businessConfig.phone): string | null {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 13) return null;
  return `tel:${digits}`;
}

export function normalizeInstagramHandle(handle: string): string {
  return handle.trim().replace(/^@/, '');
}

export function isValidInstagramHandle(handle: string): boolean {
  return /^[a-zA-Z0-9._]{1,30}$/.test(normalizeInstagramHandle(handle));
}

export function instagramUrl(handle = businessConfig.instagram): string | null {
  const normalized = normalizeInstagramHandle(handle);
  if (!isValidInstagramHandle(normalized)) return null;
  return `https://www.instagram.com/${normalized}/`;
}
