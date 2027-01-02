import { requireSupabase } from './supabase';
import type { SiteSection } from './site-content';

export type AdminService = {
  id: string;
  name: string;
  description: string;
  duration_minutes: number;
  price_cents: number;
  active: boolean;
  category: string;
  benefits: string[];
  image_url: string | null;
  sort_order: number;
};
export type AdminBarber = {
  id: string;
  name: string;
  title: string;
  initials: string;
  active: boolean;
  bio: string;
  specialties: string[];
  experience_label: string;
  photo_url: string | null;
  sort_order: number;
};
export type AdminSettings = {
  id: boolean;
  business_name: string;
  time_zone: string;
  booking_interval_minutes: number;
  booking_horizon_days: number;
  minimum_advance_minutes: number;
  buffer_minutes: number;
  phone: string | null;
  whatsapp_phone: string | null;
  address: string | null;
  street: string | null;
  neighborhood: string | null;
  city: string | null;
  whatsapp_name: string | null;
  whatsapp_url: string | null;
  instagram: string | null;
  instagram_name: string | null;
  instagram_url: string | null;
  facebook_name: string | null;
  facebook_url: string | null;
  google_maps_url: string | null;
  cancellation_policy: string | null;
  cancellation_deadline_minutes: number | null;
  logo_url: string | null;
  brand_tagline: string;
};
export type BusinessHour = {
  iso_weekday: number;
  is_closed: boolean;
  open_minute: number | null;
  close_minute: number | null;
};
export type AdminSettingsPayload = Pick<AdminSettings, 'business_name' | 'time_zone' | 'booking_interval_minutes' | 'booking_horizon_days' | 'minimum_advance_minutes' | 'buffer_minutes' | 'cancellation_policy' | 'cancellation_deadline_minutes' | 'logo_url'>;
export type AdminContactPayload = Pick<AdminSettings, 'phone' | 'street' | 'neighborhood' | 'city' | 'whatsapp_name' | 'whatsapp_url' | 'instagram_name' | 'instagram_url' | 'facebook_name' | 'facebook_url' | 'google_maps_url'>;

const serviceColumns = 'id, name, description, duration_minutes, price_cents, active, category, benefits, image_url, sort_order';
const barberColumns = 'id, name, title, initials, active, bio, specialties, experience_label, photo_url, sort_order';

export async function listAdminServices(): Promise<AdminService[]> {
  const { data, error } = await requireSupabase().from('agenda_services').select(serviceColumns).order('sort_order').order('name');
  if (error) throw error;
  return (data || []) as AdminService[];
}

export async function saveAdminService(value: AdminService) {
  const { error } = await requireSupabase().from('agenda_services').upsert(value, { onConflict: 'id' });
  if (error) throw error;
}

export async function listAdminBarbers(): Promise<AdminBarber[]> {
  const { data, error } = await requireSupabase().from('agenda_barbers').select(barberColumns).order('sort_order').order('name');
  if (error) throw error;
  return (data || []) as AdminBarber[];
}

export async function saveAdminBarber(value: AdminBarber) {
  const { error } = await requireSupabase().from('agenda_barbers').upsert(value, { onConflict: 'id' });
  if (error) throw error;
}

export async function loadAdminSiteSections(): Promise<SiteSection[]> {
  const { data, error } = await requireSupabase()
    .from('site_sections')
    .select('section_key, page_key, label, eyebrow, title, highlight, subtitle, body, secondary_title, secondary_body, tertiary_title, tertiary_body, image_url, image_alt, cta_label, cta_url, secondary_cta_label, secondary_cta_url, meta_title, meta_description, sort_order, is_published, design, settings')
    .order('page_key').order('sort_order');
  if (error) throw error;
  return (data || []) as SiteSection[];
}

export async function saveAdminSiteSection(section: SiteSection) {
  const { error } = await requireSupabase().from('site_sections').upsert(section, { onConflict: 'section_key' });
  if (error) throw error;
}

export async function loadAdminSettings(): Promise<{ settings: AdminSettings; hours: BusinessHour[] }> {
  const client = requireSupabase();
  const [settingsResult, hoursResult] = await Promise.all([
    client.from('agenda_settings').select('id, business_name, time_zone, booking_interval_minutes, booking_horizon_days, minimum_advance_minutes, buffer_minutes, phone, whatsapp_phone, address, street, neighborhood, city, whatsapp_name, whatsapp_url, instagram, instagram_name, instagram_url, facebook_name, facebook_url, google_maps_url, cancellation_policy, cancellation_deadline_minutes, logo_url, brand_tagline').eq('id', true).single(),
    client.from('agenda_business_hours').select('iso_weekday, is_closed, open_minute, close_minute').order('iso_weekday'),
  ]);
  if (settingsResult.error) throw settingsResult.error;
  if (hoursResult.error) throw hoursResult.error;
  return { settings: settingsResult.data as AdminSettings, hours: (hoursResult.data || []) as BusinessHour[] };
}

export async function saveAdminSettings(settings: AdminSettingsPayload) {
  const client = requireSupabase();
  const { error: settingsError } = await client.from('agenda_settings').update(settings).eq('id', true);
  if (settingsError) throw settingsError;
}

export async function saveAdminContactSettings(settings: AdminContactPayload) {
  const { error } = await requireSupabase().from('agenda_settings').update({ ...settings, address: settings.street }).eq('id', true);
  if (error) throw error;
}

export async function saveAdminBusinessHours(hours: BusinessHour[]) {
  const { error } = await requireSupabase().from('agenda_business_hours').upsert(hours, { onConflict: 'iso_weekday' });
  if (error) throw error;
}

export async function uploadSiteImage(file: File, folder: 'content' | 'services' | 'professionals' | 'brand' = 'content') {
  const acceptedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
  if (!acceptedTypes.has(file.type)) throw new Error('Use uma imagem JPEG, PNG ou WebP.');
  if (file.size > 5 * 1024 * 1024) throw new Error('A imagem precisa ter até 5 MB.');
  const extension = file.type === 'image/jpeg' ? 'jpg' : file.type === 'image/png' ? 'png' : 'webp';
  const path = `${folder}/${crypto.randomUUID()}.${extension}`;
  const { data, error } = await requireSupabase().storage.from('barberestilo-site').upload(path, file, {
    cacheControl: '31536000',
    contentType: file.type,
    upsert: false,
  });
  if (error) throw error;
  return requireSupabase().storage.from('barberestilo-site').getPublicUrl(data.path).data.publicUrl;
}

export function slugify(value: string) {
  const slug = value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return slug;
}

export function parseLineList(value: string) {
  return value.split('\n').map((line) => line.trim()).filter(Boolean);
}

export function formatMinuteInput(value: number | null) {
  if (value === null || !Number.isInteger(value)) return '';
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
}

export function parseMinuteInput(value: string) {
  if (value === '24:00') return 1440;
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return null;
  const [hour, minute] = value.split(':').map(Number);
  return hour * 60 + minute;
}
