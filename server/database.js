import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const SERVICES = [
  { id: 'corte', name: 'Corte', description: 'Corte na tesoura ou máquina', duration: 45, price: 6500 },
  { id: 'barba', name: 'Barba', description: 'Desenho, toalha quente e acabamento', duration: 30, price: 4500 },
  { id: 'combo', name: 'Corte + barba', description: 'O cuidado completo, sem pressa', duration: 75, price: 9900 },
];

const BARBERS = [
  { id: 'andre', name: 'André', title: 'Barbeiro sênior', initials: 'A' },
  { id: 'rafael', name: 'Rafael', title: 'Especialista em degradê', initials: 'R' },
  { id: 'caio', name: 'Caio', title: 'Corte clássico e barba', initials: 'C' },
];

export function createDatabase(databasePath = process.env.DATABASE_PATH || './data/barbearia.sqlite') {
  if (databasePath !== ':memory:') mkdirSync(dirname(databasePath), { recursive: true });

  const db = new Database(databasePath);
  db.pragma('foreign_keys = ON');
  if (databasePath !== ':memory:') db.pragma('journal_mode = WAL');
  db.pragma('busy_timeout = 5000');

  db.exec(`
    CREATE TABLE IF NOT EXISTS services (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
      price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
      active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))
    );

    CREATE TABLE IF NOT EXISTS barbers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      title TEXT NOT NULL,
      initials TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      service_id TEXT NOT NULL REFERENCES services(id),
      barber_id TEXT NOT NULL REFERENCES barbers(id),
      booking_date TEXT NOT NULL,
      start_minute INTEGER NOT NULL,
      end_minute INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS bookings_by_date_barber
      ON bookings (booking_date, barber_id, status, start_minute, end_minute);

    CREATE TABLE IF NOT EXISTS admin_sessions (
      token_hash TEXT PRIMARY KEY,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  const seedCatalog = db.transaction(() => {
    const serviceCount = db.prepare('SELECT COUNT(*) AS count FROM services').get().count;
    if (serviceCount === 0) {
      const insert = db.prepare(`
        INSERT INTO services (id, name, description, duration_minutes, price_cents)
        VALUES (@id, @name, @description, @duration, @price)
      `);
      for (const service of SERVICES) insert.run(service);
    }

    const barberCount = db.prepare('SELECT COUNT(*) AS count FROM barbers').get().count;
    if (barberCount === 0) {
      const insert = db.prepare(`
        INSERT INTO barbers (id, name, title, initials) VALUES (@id, @name, @title, @initials)
      `);
      for (const barber of BARBERS) insert.run(barber);
    }
  });
  seedCatalog();

  return db;
}
