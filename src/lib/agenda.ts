import { addDays, dateInZone, mapAvailabilityRows } from './agenda-utils.ts';
import { requireSupabase } from './supabase';

const businessName = import.meta.env.VITE_BUSINESS_NAME?.trim() || 'Barberestilo';

type BookingInput = {
  customerName: string;
  customerPhone: string;
  serviceId: string;
  barberId: string;
  date: string;
  time: string;
  notes: string;
};

type BookingConfirmation = {
  id: string;
  customerName: string;
  service: string;
  barber: string;
  date: string;
  time: string;
  endTime: string;
  priceCents: number;
};

type AdminBookingRow = {
  id: string;
  customer_name: string;
  customer_phone: string;
  booking_date: string;
  start_minute: number;
  end_minute: number;
  status: 'confirmed' | 'cancelled';
  notes: string;
  service_name: string;
  barber_name: string;
  price_cents: number;
};

export type PublicSettings = {
  businessName: string;
  timeZone: string;
  bookingHorizonDays: number;
  minimumAdvanceMinutes: number;
  bookingIntervalMinutes: number;
  bufferMinutes: number;
  phone: string | null;
  whatsappPhone: string | null;
  street: string | null;
  address: string | null;
  neighborhood: string | null;
  city: string | null;
  whatsappName: string | null;
  whatsappUrl: string | null;
  instagram: string | null;
  instagramName: string | null;
  instagramUrl: string | null;
  facebookName: string | null;
  facebookUrl: string | null;
  googleMapsUrl: string | null;
  cancellationPolicy: string | null;
  logoUrl: string | null;
  brandTagline: string;
  openingHours: Record<string, { closed?: boolean; open?: string; close?: string }>;
};

export async function loadPublicSettings(): Promise<PublicSettings> {
  const { data, error } = await requireSupabase().rpc('agenda_public_settings');
  if (error) throw error;
  return data as PublicSettings;
}

export async function loadCatalog() {
  const client = requireSupabase();
  const [servicesResult, barbersResult, settingsResult] = await Promise.all([
    client.from('agenda_services')
      .select('id, name, description, duration_minutes, price_cents, category, benefits, image_url, sort_order')
      .eq('active', true)
      .order('sort_order')
      .order('price_cents'),
    client.from('agenda_barbers')
      .select('id, name, title, initials, bio, specialties, experience_label, photo_url, sort_order')
      .eq('active', true)
      .order('sort_order')
      .order('name'),
    client.rpc('agenda_public_settings'),
  ]);

  if (servicesResult.error) throw servicesResult.error;
  if (barbersResult.error) throw barbersResult.error;
  if (settingsResult.error) throw settingsResult.error;
  const settings = settingsResult.data as PublicSettings | null;
  if (!settings) throw new Error('Configure os dados da agenda antes de abrir reservas.');

  const today = dateInZone(new Date(), settings.timeZone);
  return {
    business: {
      name: settings.businessName || businessName,
      today,
      maxDate: addDays(today, settings.bookingHorizonDays),
    },
    services: (servicesResult.data || []).map((service) => ({
      id: service.id,
      name: service.name,
      description: service.description,
      durationMinutes: service.duration_minutes,
      priceCents: service.price_cents,
      category: service.category,
      benefits: service.benefits || [],
      imageUrl: service.image_url,
    })),
    barbers: (barbersResult.data || []).map((barber) => ({
      ...barber,
      bio: barber.bio || '',
      specialties: barber.specialties || [],
      experienceLabel: barber.experience_label || '',
      photoUrl: barber.photo_url,
    })),
  };
}

export async function loadAvailability(date: string, serviceId: string, barberId: string) {
  const { data, error } = await requireSupabase().rpc('agenda_available_slots', {
    p_date: date,
    p_service_id: serviceId,
    p_barber_id: barberId,
  });
  if (error) throw error;
  return mapAvailabilityRows(data || []);
}

export async function createBooking(values: BookingInput): Promise<BookingConfirmation> {
  const { data, error } = await requireSupabase().rpc('agenda_create_booking', {
    p_customer_name: values.customerName,
    p_customer_phone: values.customerPhone,
    p_service_id: values.serviceId,
    p_barber_id: values.barberId,
    p_booking_date: values.date,
    p_start_time: values.time,
    p_notes: values.notes || '',
  });
  if (error) throw error;
  return data;
}

export async function hasAdminSession(): Promise<boolean> {
  const client = requireSupabase();
  const { data: sessionData, error: sessionError } = await client.auth.getSession();
  if (sessionError) throw sessionError;
  if (!sessionData.session) return false;

  const { data: isAdmin, error } = await client.rpc('agenda_is_admin');
  if (error) throw error;
  if (!isAdmin) await client.auth.signOut();
  return Boolean(isAdmin);
}

export async function listAdminBookings(date: string) {
  const { data, error } = await requireSupabase()
    .from('agenda_bookings')
    .select('id, customer_name, customer_phone, booking_date, start_minute, end_minute, status, notes, service_name, barber_name, price_cents')
    .eq('booking_date', date)
    .order('start_minute');
  if (error) throw error;

  const rows = (data || []) as unknown as AdminBookingRow[];
  return rows.map((booking) => ({
    id: booking.id,
    customerName: booking.customer_name,
    customerPhone: booking.customer_phone,
    date: booking.booking_date,
    time: minuteToTime(booking.start_minute),
    endTime: minuteToTime(booking.end_minute),
    startMinute: booking.start_minute,
    endMinute: booking.end_minute,
    status: booking.status,
    notes: booking.notes,
    service: booking.service_name,
    priceCents: booking.price_cents,
    barber: booking.barber_name,
  }));
}

export async function cancelAdminBooking(id: string) {
  const { error } = await requireSupabase().rpc('agenda_cancel_booking', { p_booking_id: id });
  if (error) throw error;
}

export async function signInAdmin(email: string, password: string) {
  const client = requireSupabase();
  const { error } = await client.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;

  const { data: isAdmin, error: roleError } = await client.rpc('agenda_is_admin');
  if (roleError || !isAdmin) {
    await client.auth.signOut();
    if (roleError) throw roleError;
    throw new Error('Esta conta ainda não tem acesso administrativo.');
  }
}

export async function signOutAdmin() {
  const { error } = await requireSupabase().auth.signOut();
  if (error) throw error;
}

function minuteToTime(minutes: number) {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}
