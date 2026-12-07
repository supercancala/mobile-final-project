import path from 'node:path';
import Database from 'better-sqlite3';
import { DB_PATH } from './config';

const resolvedDbPath = path.isAbsolute(DB_PATH)
  ? DB_PATH
  : path.resolve(process.cwd(), DB_PATH);

export const db = new Database(resolvedDbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export interface UserRow {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  terms_accepted: number;
  terms_accepted_at: string | null;
  created_at: string;
}

export interface VenueRow {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  category: string;
  currency: string;
}

export interface ParkingZoneRow {
  id: string;
  venue_id: string;
  name: string;
  price_amount: number;
  pricing_unit: 'hourly' | 'flat';
  price_label: string;
  is_covered: number;
  total_spots: number;
  available_spots: number;
}

export interface ReservationRow {
  id: string;
  user_id: string;
  venue_id: string;
  zone_id: string;
  license_plate: string;
  hours: number;
  total_cost: number;
  currency: string;
  status: 'active' | 'cancelled';
  pass_token: string;
  idempotency_key: string | null;
  start_time: string | null;
  created_at: string;
  updated_at: string;
}

interface SeedZone {
  id: string;
  name: string;
  priceAmount: number;
  pricingUnit: 'hourly' | 'flat';
  priceLabel: string;
  isCovered: boolean;
  spots: number;
}

interface SeedVenue {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  category: string;
  zones: SeedZone[];
}

const SEED_VENUES: SeedVenue[] = [
  {
    id: 'venue-galerias',
    name: 'Galerías Santo Domingo',
    address: 'Km 7 Carretera a Masaya',
    latitude: 12.1045,
    longitude: -86.2489,
    category: 'shopping',
    zones: [
      {
        id: 'zone-galerias-subterraneo',
        name: 'Parqueo Subterráneo (Techado)',
        priceAmount: 90,
        pricingUnit: 'hourly',
        priceLabel: 'C$90/hr',
        isCovered: true,
        spots: 8,
      },
      {
        id: 'zone-galerias-limon-1-2',
        name: 'Parqueo Limón Nivel 1–2 (Techado)',
        priceAmount: 70,
        pricingUnit: 'hourly',
        priceLabel: 'C$70/hr',
        isCovered: true,
        spots: 14,
      },
      {
        id: 'zone-galerias-limon-3-4',
        name: 'Parqueo Limón Nivel 3–4',
        priceAmount: 50,
        pricingUnit: 'hourly',
        priceLabel: 'C$50/hr',
        isCovered: false,
        spots: 22,
      },
      {
        id: 'zone-galerias-siman',
        name: 'Exterior Lado Simán',
        priceAmount: 40,
        pricingUnit: 'hourly',
        priceLabel: 'C$40/hr',
        isCovered: false,
        spots: 19,
      },
    ],
  },
  {
    id: 'venue-metrocentro',
    name: 'Metrocentro Managua',
    address: 'Rotonda Rubén Darío',
    latitude: 12.1279,
    longitude: -86.2654,
    category: 'shopping',
    zones: [
      {
        id: 'zone-metro-sotano',
        name: 'Sótano Techado Principal',
        priceAmount: 75,
        pricingUnit: 'hourly',
        priceLabel: 'C$75/hr',
        isCovered: true,
        spots: 10,
      },
      {
        id: 'zone-metro-norte',
        name: 'Exterior Norte',
        priceAmount: 45,
        pricingUnit: 'hourly',
        priceLabel: 'C$45/hr',
        isCovered: false,
        spots: 25,
      },
    ],
  },
  {
    id: 'venue-polideportivo',
    name: 'Polideportivo Alexis Argüello',
    address: 'Pista Solidaridad',
    latitude: 12.1534,
    longitude: -86.2752,
    category: 'venue',
    zones: [
      {
        id: 'zone-poli-vip',
        name: 'Zona VIP Acceso Sur',
        priceAmount: 250,
        pricingUnit: 'flat',
        priceLabel: 'C$250',
        isCovered: false,
        spots: 6,
      },
      {
        id: 'zone-poli-norte',
        name: 'Parqueo General Norte',
        priceAmount: 150,
        pricingUnit: 'flat',
        priceLabel: 'C$150',
        isCovered: false,
        spots: 18,
      },
    ],
  },
  {
    id: 'venue-estadio',
    name: 'Estadio Nacional Soberanía',
    address: 'Contiguo a UNI',
    latitude: 12.1489,
    longitude: -86.2831,
    category: 'venue',
    zones: [
      {
        id: 'zone-estadio-homeplate',
        name: 'Estacionamiento Oficial Home Plate',
        priceAmount: 200,
        pricingUnit: 'flat',
        priceLabel: 'C$200',
        isCovered: false,
        spots: 12,
      },
      {
        id: 'zone-estadio-este',
        name: 'Zona Este Graderías',
        priceAmount: 120,
        pricingUnit: 'flat',
        priceLabel: 'C$120',
        isCovered: false,
        spots: 34,
      },
    ],
  },
  {
    id: 'venue-uam',
    name: 'UAM — Universidad Americana',
    address: 'Camino de Oriente',
    latitude: 12.1098,
    longitude: -86.2564,
    category: 'university',
    zones: [
      {
        id: 'zone-uam-docentes',
        name: 'Parqueo Techado Docentes/Visitantes',
        priceAmount: 50,
        pricingUnit: 'hourly',
        priceLabel: 'C$50/hr',
        isCovered: true,
        spots: 9,
      },
      {
        id: 'zone-uam-estudiantil',
        name: 'Zona Estudiantil Portón Principal',
        priceAmount: 30,
        pricingUnit: 'hourly',
        priceLabel: 'C$30/hr',
        isCovered: false,
        spots: 20,
      },
    ],
  },
];

export function initializeDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      terms_accepted INTEGER NOT NULL DEFAULT 0,
      terms_accepted_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS venues (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      address TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      category TEXT NOT NULL,
      currency TEXT NOT NULL DEFAULT 'C$'
    );

    CREATE TABLE IF NOT EXISTS parking_zones (
      id TEXT PRIMARY KEY,
      venue_id TEXT NOT NULL,
      name TEXT NOT NULL,
      price_amount REAL NOT NULL,
      pricing_unit TEXT NOT NULL CHECK (pricing_unit IN ('hourly', 'flat')),
      price_label TEXT NOT NULL,
      is_covered INTEGER NOT NULL DEFAULT 0,
      total_spots INTEGER NOT NULL,
      available_spots INTEGER NOT NULL,
      FOREIGN KEY (venue_id) REFERENCES venues(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS reservations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      venue_id TEXT NOT NULL,
      zone_id TEXT NOT NULL,
      license_plate TEXT NOT NULL,
      hours INTEGER NOT NULL DEFAULT 1,
      total_cost REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'C$',
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled')),
      pass_token TEXT NOT NULL,
      idempotency_key TEXT UNIQUE,
      start_time TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (venue_id) REFERENCES venues(id),
      FOREIGN KEY (zone_id) REFERENCES parking_zones(id)
    );

    CREATE INDEX IF NOT EXISTS idx_parking_zones_venue_id ON parking_zones(venue_id);
    CREATE INDEX IF NOT EXISTS idx_reservations_user_id ON reservations(user_id);
  `);

  // Migration for databases created before reservations had a chosen start time.
  const reservationColumns = db.prepare('PRAGMA table_info(reservations)').all() as { name: string }[];
  if (!reservationColumns.some((column) => column.name === 'start_time')) {
    db.exec('ALTER TABLE reservations ADD COLUMN start_time TEXT');
  }

  const countRow = db
    .prepare('SELECT COUNT(*) AS count FROM venues')
    .get() as { count: number };

  if (countRow.count === 0) {
    const insertVenue = db.prepare(`
      INSERT INTO venues (id, name, address, latitude, longitude, category, currency)
      VALUES (?, ?, ?, ?, ?, ?, 'C$')
    `);

    const insertZone = db.prepare(`
      INSERT INTO parking_zones (
        id, venue_id, name, price_amount, pricing_unit, price_label,
        is_covered, total_spots, available_spots
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const seedAll = db.transaction(() => {
      for (const venue of SEED_VENUES) {
        insertVenue.run(
          venue.id,
          venue.name,
          venue.address,
          venue.latitude,
          venue.longitude,
          venue.category
        );

        for (const zone of venue.zones) {
          insertZone.run(
            zone.id,
            venue.id,
            zone.name,
            zone.priceAmount,
            zone.pricingUnit,
            zone.priceLabel,
            zone.isCovered ? 1 : 0,
            zone.spots,
            zone.spots
          );
        }
      }
    });

    seedAll();
  }
}
