import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../server/app.js';
import { createDatabase } from '../server/database.js';

const testDate = '2026-12-18';
let db;
let app;
let admin;

beforeEach(() => {
  db = createDatabase(':memory:');
  app = createApp({
    db,
    adminPassword: 'senha-de-teste-segura',
    sessionSecret: 'chave-de-teste-com-pelo-menos-32-caracteres',
    businessName: 'Barbearia Teste',
    now: () => new Date('2026-12-16T15:00:00.000Z'),
  });
  admin = request.agent(app);
});

afterEach(() => {
  db.close();
});

async function signIn() {
  await admin.post('/api/admin/login').send({ password: 'senha-de-teste-segura' }).expect(200);
}

function makeBooking(overrides = {}) {
  return request(app).post('/api/bookings').send({
    customerName: 'Marina Oliveira',
    customerPhone: '(51) 99999-1234',
    serviceId: 'corte',
    barberId: 'andre',
    date: testDate,
    time: '09:00',
    notes: '',
    ...overrides,
  });
}

describe('API da agenda da barbearia', () => {
  it('expõe o catálogo inicial e horário de funcionamento', async () => {
    const response = await request(app).get('/api/catalog').expect(200);
    expect(response.body.business).toMatchObject({ name: 'Barbearia Teste', today: '2026-12-16' });
    expect(response.body.services).toHaveLength(3);
    expect(response.body.barbers.map((barber) => barber.id)).toContain('andre');
  });

  it('apresenta horários livres respeitando duração e expediente', async () => {
    const response = await request(app)
      .get('/api/availability')
      .query({ date: testDate, serviceId: 'corte', barberId: 'andre' })
      .expect(200);
    expect(response.body.durationMinutes).toBe(45);
    expect(response.body.slots[0].time).toBe('09:00');
    expect(response.body.slots.at(-1).time).toBe('18:00');
  });

  it('valida dados antes de aceitar uma reserva', async () => {
    await makeBooking({ customerName: 'A', customerPhone: '123' })
      .expect(400)
      .expect(({ body }) => expect(body.error).toBeTruthy());
  });

  it('cria uma reserva e remove horários que entram em conflito', async () => {
    const result = await makeBooking().expect(201);
    expect(result.body.booking).toMatchObject({
      customerName: 'Marina Oliveira',
      service: 'Corte',
      barber: 'André',
      time: '09:00',
      endTime: '09:45',
    });

    const availability = await request(app)
      .get('/api/availability')
      .query({ date: testDate, serviceId: 'corte', barberId: 'andre' })
      .expect(200);
    expect(availability.body.slots.map((slot) => slot.time)).not.toContain('09:00');
    expect(availability.body.slots.map((slot) => slot.time)).not.toContain('09:30');
  });

  it('retorna conflito em vez de duplicar um horário já reservado', async () => {
    await makeBooking().expect(201);
    await makeBooking({ customerName: 'Outro cliente' })
      .expect(409)
      .expect(({ body }) => expect(body.error).toMatch(/reservado/i));
  });

  it('recusa datas fechadas e datas passadas', async () => {
    await request(app).get('/api/availability')
      .query({ date: '2026-12-20', serviceId: 'corte', barberId: 'andre' })
      .expect(400);
    await request(app).get('/api/availability')
      .query({ date: '2026-12-15', serviceId: 'corte', barberId: 'andre' })
      .expect(400);
  });

  it('protege a agenda administrativa e permite cancelar reservas após autenticar', async () => {
    await makeBooking().expect(201);
    await request(app).get('/api/admin/bookings').expect(401);
    await signIn();

    const agenda = await admin.get('/api/admin/bookings').query({ date: testDate }).expect(200);
    expect(agenda.body.bookings).toHaveLength(1);
    expect(agenda.body.bookings[0].customerPhone).toBe('(51) 99999-1234');

    await admin.post(`/api/admin/bookings/${agenda.body.bookings[0].id}/cancel`).expect(200);
    const afterCancel = await admin.get('/api/admin/bookings').query({ date: testDate }).expect(200);
    expect(afterCancel.body.bookings[0].status).toBe('cancelled');
  });

  it('define cookie administrativa HttpOnly e SameSite Strict', async () => {
    const response = await request(app).post('/api/admin/login').send({ password: 'senha-de-teste-segura' }).expect(200);
    expect(response.headers['set-cookie'][0]).toMatch(/HttpOnly/);
    expect(response.headers['set-cookie'][0]).toMatch(/SameSite=Strict/);
  });

  it('bloqueia login administrativo iniciado por outra origem', async () => {
    await request(app).post('/api/admin/login')
      .set('Origin', 'https://origem-maliciosa.example')
      .send({ password: 'senha-de-teste-segura' })
      .expect(403);
  });
});
