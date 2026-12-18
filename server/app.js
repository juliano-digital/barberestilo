import express from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';

const TIME_ZONE = 'America/Sao_Paulo';
const OPEN_MINUTE = 9 * 60;
const CLOSE_MINUTE = 19 * 60;
const SLOT_STEP = 30;
const MAX_DAYS_AHEAD = 60;
const SESSION_COOKIE = 'barbearia_admin';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const bookingSchema = z.object({
  customerName: z.string().trim().min(2).max(80),
  customerPhone: z.string().trim().min(10).max(24).refine((value) => {
    const digits = value.replace(/\D/g, '');
    return digits.length >= 10 && digits.length <= 13;
  }, 'Informe um telefone válido com DDD.'),
  serviceId: z.string().trim().min(1).max(40),
  barberId: z.string().trim().min(1).max(40),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
  notes: z.string().trim().max(300).optional().default(''),
});

function dateInZone(date, timeZone = TIME_ZONE) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const value = Object.fromEntries(parts.map(({ type, value: part }) => [type, part]));
  return `${value.year}-${value.month}-${value.day}`;
}

function minuteInZone(date, timeZone = TIME_ZONE) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const value = Object.fromEntries(parts.map(({ type, value: part }) => [type, part]));
  return Number(value.hour) * 60 + Number(value.minute);
}

function dateIsReal(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T12:00:00.000Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

function addDays(date, count) {
  const parsed = new Date(`${date}T12:00:00.000Z`);
  parsed.setUTCDate(parsed.getUTCDate() + count);
  return parsed.toISOString().slice(0, 10);
}

function isOpenDate(date) {
  return new Date(`${date}T12:00:00.000Z`).getUTCDay() !== 0;
}

function minutesToTime(minutes) {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

function asPublicService(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    durationMinutes: row.duration_minutes,
    priceCents: row.price_cents,
  };
}

function asPublicBarber(row) {
  return { id: row.id, name: row.name, title: row.title, initials: row.initials };
}

function hash(value) {
  return createHash('sha256').update(value).digest('hex');
}

function sessionHash(value, secret) {
  return createHmac('sha256', secret).update(value).digest('hex');
}

function readCookie(header, cookieName) {
  if (!header) return '';
  for (const item of header.split(';')) {
    const [name, ...rest] = item.trim().split('=');
    if (name === cookieName) {
      try {
        return decodeURIComponent(rest.join('='));
      } catch {
        return '';
      }
    }
  }
  return '';
}

function isValidCalendarDate(date) {
  return typeof date === 'string' && dateIsReal(date);
}

function bookableDateError(date, today) {
  if (!dateIsReal(date)) return 'Escolha uma data válida.';
  if (date < today) return 'Não é possível agendar em uma data passada.';
  if (date > addDays(today, MAX_DAYS_AHEAD)) return 'A agenda está aberta para os próximos 60 dias.';
  if (!isOpenDate(date)) return 'A barbearia não abre aos domingos.';
  return '';
}

function jsonError(res, status, message) {
  return res.status(status).json({ error: message });
}

export function createApp({
  db,
  adminPassword = process.env.ADMIN_PASSWORD || '',
  sessionSecret = process.env.SESSION_SECRET || '',
  businessName = process.env.BUSINESS_NAME || 'Barbearia',
  now = () => new Date(),
  timeZone = process.env.TIME_ZONE || TIME_ZONE,
  production = process.env.NODE_ENV === 'production',
} = {}) {
  if (!db) throw new Error('createApp precisa receber uma conexão SQLite.');

  const app = express();
  app.disable('x-powered-by');
  app.use(helmet({ contentSecurityPolicy: production ? undefined : false }));
  app.use(express.json({ limit: '24kb' }));

  const apiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 180, standardHeaders: 'draft-8', legacyHeaders: false });
  const bookingLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: 'draft-8', legacyHeaders: false });
  const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: 'draft-8', legacyHeaders: false });
  app.use('/api', apiLimiter);

  function requireAdmin(req, res, next) {
    const token = readCookie(req.headers.cookie, SESSION_COOKIE);
    if (!token || !sessionSecret) return jsonError(res, 401, 'Entre na área administrativa para continuar.');
    const tokenHash = sessionHash(token, sessionSecret);

    const session = db.prepare('SELECT expires_at FROM admin_sessions WHERE token_hash = ?').get(tokenHash);
    if (!session || Date.parse(session.expires_at) <= now().valueOf()) {
      if (session) db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(tokenHash);
      return jsonError(res, 401, 'Sua sessão expirou. Entre novamente.');
    }
    req.adminSessionHash = tokenHash;
    next();
  }

  function requireSameOrigin(req, res, next) {
    const origin = req.get('origin');
    if (!origin) return next();
    try {
      const originUrl = new URL(origin);
      const requestHost = (req.get('host') || '').toLowerCase();
      const matches = production
        ? originUrl.protocol === 'https:' && originUrl.host.toLowerCase() === requestHost
        : originUrl.hostname.toLowerCase() === requestHost.split(':')[0];
      if (!matches) return jsonError(res, 403, 'Origem não permitida.');
    } catch {
      return jsonError(res, 403, 'Origem não permitida.');
    }
    return next();
  }

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

  app.get('/api/catalog', (_req, res) => {
    const today = dateInZone(now(), timeZone);
    res.json({
      business: {
        name: businessName,
        today,
        maxDate: addDays(today, MAX_DAYS_AHEAD),
        openingHours: 'Segunda a sábado, das 9h às 19h',
      },
      services: db.prepare('SELECT id, name, description, duration_minutes, price_cents FROM services WHERE active = 1 ORDER BY price_cents').all().map(asPublicService),
      barbers: db.prepare('SELECT id, name, title, initials FROM barbers WHERE active = 1 ORDER BY name').all().map(asPublicBarber),
    });
  });

  app.get('/api/availability', (req, res) => {
    const { date, serviceId, barberId } = req.query;
    if (typeof date !== 'string' || typeof serviceId !== 'string' || typeof barberId !== 'string') {
      return jsonError(res, 400, 'Informe serviço, profissional e data para consultar horários.');
    }

    const today = dateInZone(now(), timeZone);
    const dateError = bookableDateError(date, today);
    if (dateError) return jsonError(res, 400, dateError);

    const service = db.prepare('SELECT duration_minutes FROM services WHERE id = ? AND active = 1').get(serviceId);
    const barber = db.prepare('SELECT id FROM barbers WHERE id = ? AND active = 1').get(barberId);
    if (!service || !barber) return jsonError(res, 404, 'Serviço ou profissional indisponível.');

    const currentMinute = date === today ? minuteInZone(now(), timeZone) : -1;
    const existing = db.prepare(`
      SELECT start_minute, end_minute FROM bookings
      WHERE booking_date = ? AND barber_id = ? AND status = 'confirmed'
    `).all(date, barberId);

    const slots = [];
    for (let start = OPEN_MINUTE; start + service.duration_minutes <= CLOSE_MINUTE; start += SLOT_STEP) {
      if (date === today && start <= currentMinute) continue;
      const end = start + service.duration_minutes;
      const overlaps = existing.some((booking) => start < booking.end_minute && end > booking.start_minute);
      if (!overlaps) slots.push({ time: minutesToTime(start), startMinute: start });
    }

    res.json({ date, durationMinutes: service.duration_minutes, slots });
  });

  app.post('/api/bookings', bookingLimiter, (req, res) => {
    const parsed = bookingSchema.safeParse(req.body);
    if (!parsed.success) return jsonError(res, 400, parsed.error.issues[0]?.message || 'Confira os dados informados.');
    const data = parsed.data;
    const today = dateInZone(now(), timeZone);
    const dateError = bookableDateError(data.date, today);
    if (dateError) return jsonError(res, 400, dateError);

    const service = db.prepare('SELECT id, name, duration_minutes, price_cents FROM services WHERE id = ? AND active = 1').get(data.serviceId);
    const barber = db.prepare('SELECT id, name FROM barbers WHERE id = ? AND active = 1').get(data.barberId);
    if (!service || !barber) return jsonError(res, 400, 'Serviço ou profissional indisponível. Atualize a página e tente novamente.');

    const [hour, minute] = data.time.split(':').map(Number);
    const start = hour * 60 + minute;
    const end = start + service.duration_minutes;
    if (start < OPEN_MINUTE || start % SLOT_STEP !== 0 || end > CLOSE_MINUTE) {
      return jsonError(res, 400, 'Esse horário não faz parte da agenda. Escolha um dos horários disponíveis.');
    }
    if (data.date === today && start <= minuteInZone(now(), timeZone)) {
      return jsonError(res, 400, 'Esse horário já passou. Escolha outro horário.');
    }

    const bookingId = randomUUID();
    try {
      const createBooking = db.transaction(() => {
        const conflict = db.prepare(`
          SELECT id FROM bookings
          WHERE booking_date = ? AND barber_id = ? AND status = 'confirmed'
            AND start_minute < ? AND end_minute > ?
          LIMIT 1
        `).get(data.date, barber.id, end, start);
        if (conflict) return false;

        db.prepare(`
          INSERT INTO bookings (
            id, customer_name, customer_phone, service_id, barber_id,
            booking_date, start_minute, end_minute, status, notes, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?, ?)
        `).run(
          bookingId,
          data.customerName,
          data.customerPhone.replace(/\s+/g, ' ').trim(),
          service.id,
          barber.id,
          data.date,
          start,
          end,
          data.notes,
          now().toISOString(),
        );
        return true;
      }).immediate();

      if (!createBooking) return jsonError(res, 409, 'Esse horário acabou de ser reservado. Escolha outro.');
    } catch {
      return jsonError(res, 500, 'Não foi possível salvar o agendamento. Tente novamente.');
    }

    res.status(201).json({
      booking: {
        id: bookingId,
        customerName: data.customerName,
        service: service.name,
        barber: barber.name,
        date: data.date,
        time: data.time,
        endTime: minutesToTime(end),
        priceCents: service.price_cents,
      },
    });
  });

  app.post('/api/admin/login', loginLimiter, requireSameOrigin, (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!adminPassword || !sessionSecret) {
      return jsonError(res, 503, 'A área administrativa ainda não foi configurada. Defina ADMIN_PASSWORD e SESSION_SECRET.');
    }

    const supplied = Buffer.from(hash(password));
    const expected = Buffer.from(hash(adminPassword));
    if (!timingSafeEqual(supplied, expected)) return jsonError(res, 401, 'Senha incorreta. Tente novamente.');

    const token = randomBytes(32).toString('base64url');
    const createdAt = now();
    const expiresAt = new Date(createdAt.valueOf() + SESSION_TTL_MS);
    const tokenHash = sessionHash(token, sessionSecret);
    db.prepare('DELETE FROM admin_sessions WHERE expires_at <= ?').run(createdAt.toISOString());
    db.prepare('INSERT INTO admin_sessions (token_hash, expires_at, created_at) VALUES (?, ?, ?)')
      .run(tokenHash, expiresAt.toISOString(), createdAt.toISOString());

    const secure = production ? '; Secure' : '';
    res.setHeader('Set-Cookie', `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_TTL_MS / 1000}${secure}`);
    res.json({ authenticated: true, expiresAt: expiresAt.toISOString() });
  });

  app.get('/api/admin/session', requireAdmin, (_req, res) => res.json({ authenticated: true }));

  app.post('/api/admin/logout', requireAdmin, requireSameOrigin, (req, res) => {
    db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(req.adminSessionHash);
    const secure = production ? '; Secure' : '';
    res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure}`);
    res.json({ authenticated: false });
  });

  app.get('/api/admin/bookings', requireAdmin, (req, res) => {
    const date = typeof req.query.date === 'string' ? req.query.date : dateInZone(now(), timeZone);
    if (!isValidCalendarDate(date)) return jsonError(res, 400, 'Escolha uma data válida.');

    const bookings = db.prepare(`
      SELECT b.id, b.customer_name, b.customer_phone, b.booking_date,
        b.start_minute, b.end_minute, b.status, b.notes,
        s.name AS service_name, s.price_cents,
        p.name AS barber_name
      FROM bookings b
      JOIN services s ON s.id = b.service_id
      JOIN barbers p ON p.id = b.barber_id
      WHERE b.booking_date = ?
      ORDER BY b.start_minute
    `).all(date).map((booking) => ({
      id: booking.id,
      customerName: booking.customer_name,
      customerPhone: booking.customer_phone,
      date: booking.booking_date,
      time: minutesToTime(booking.start_minute),
      endTime: minutesToTime(booking.end_minute),
      status: booking.status,
      notes: booking.notes,
      service: booking.service_name,
      priceCents: booking.price_cents,
      barber: booking.barber_name,
    }));
    res.json({ date, bookings });
  });

  app.post('/api/admin/bookings/:id/cancel', requireAdmin, requireSameOrigin, (req, res) => {
    const id = typeof req.params.id === 'string' ? req.params.id : '';
    const result = db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ? AND status = 'confirmed'").run(id);
    if (!result.changes) return jsonError(res, 404, 'Agendamento não encontrado ou já cancelado.');
    res.json({ cancelled: true });
  });

  app.use('/api', (_req, res) => jsonError(res, 404, 'Rota não encontrada.'));
  app.use((error, _req, res, _next) => {
    if (res.headersSent) return;
    if (error?.type === 'entity.parse.failed') return jsonError(res, 400, 'O corpo da solicitação não é um JSON válido.');
    return jsonError(res, 500, 'Ocorreu um erro inesperado. Tente novamente.');
  });

  return app;
}
