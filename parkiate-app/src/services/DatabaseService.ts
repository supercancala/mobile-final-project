import * as SQLite from 'expo-sqlite';
import {
  ParkingVenue,
  ParkingZone,
  RawEncryptedReservationRecord,
  Reservation,
  ReservationStatus,
  ReservationSyncStatus,
  SyncAction,
  SyncQueueItem,
  VenueCategory,
} from '../models';

const DB_NAME = 'parkiate_local.db';

interface VenueDbRow {
  id: string;
  name: string;
  address: string;
  category: string;
  lat: number;
  lng: number;
}

interface ZoneDbRow {
  id: string;
  venue_id: string;
  name: string;
  hourly_rate_nio: number;
  available_spots: number;
  pricing_unit: string | null;
  price_label: string | null;
  is_covered: number | null;
  total_spots: number | null;
}

interface ReservationDbRow {
  id: string;
  server_id: string | null;
  venue_id: string;
  venue_name: string;
  zone_id: string;
  zone_name: string;
  license_plate: string;
  qr_token: string;
  start_time: string;
  hours: number;
  total_nio: number;
  status: string;
  sync_status: string;
}

interface SyncQueueDbRow {
  id: string;
  idempotency_key: string;
  action: string;
  payload_json: string;
  retry_count: number;
  created_at: string;
}

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

// One SQLite connection cannot run overlapping transactions: concurrent screens (venue refresh,
// booking, sync) used to interleave and expose half-written state (zones deleted, prices gone).
// Every transaction and every cache read goes through this FIFO queue.
let exclusiveQueue: Promise<unknown> = Promise.resolve();
function runExclusive<T>(task: () => Promise<T>): Promise<T> {
  const next = exclusiveQueue.then(task, task);
  exclusiveQueue = next.catch(() => undefined);
  return next;
}

async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await db.execAsync(`
        PRAGMA foreign_keys = ON;

        CREATE TABLE IF NOT EXISTS venues (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          address TEXT NOT NULL,
          category TEXT NOT NULL,
          lat REAL NOT NULL,
          lng REAL NOT NULL
        );

        CREATE TABLE IF NOT EXISTS parking_zones (
          id TEXT PRIMARY KEY,
          venue_id TEXT NOT NULL,
          name TEXT NOT NULL,
          hourly_rate_nio REAL NOT NULL,
          available_spots INTEGER NOT NULL,
          pricing_unit TEXT,
          price_label TEXT,
          is_covered INTEGER DEFAULT 0,
          total_spots INTEGER,
          FOREIGN KEY (venue_id) REFERENCES venues(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS reservations (
          id TEXT PRIMARY KEY,
          server_id TEXT,
          venue_id TEXT NOT NULL,
          venue_name TEXT NOT NULL,
          zone_id TEXT NOT NULL,
          zone_name TEXT NOT NULL,
          license_plate TEXT NOT NULL,
          qr_token TEXT NOT NULL,
          start_time TEXT NOT NULL,
          hours INTEGER NOT NULL,
          total_nio REAL NOT NULL,
          status TEXT NOT NULL,
          sync_status TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS sync_queue (
          id TEXT PRIMARY KEY,
          idempotency_key TEXT NOT NULL,
          action TEXT NOT NULL,
          payload_json TEXT NOT NULL,
          retry_count INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_local_zones_venue ON parking_zones(venue_id);
        CREATE INDEX IF NOT EXISTS idx_local_sync_created ON sync_queue(created_at);
      `);
      return db;
    })().catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

function normalizeCategory(raw: string): VenueCategory {
  if (raw === 'MALL' || raw === 'EVENT' || raw === 'UNIVERSITY' || raw === 'ALL') {
    return raw;
  }
  return 'ALL';
}

function mapReservationRow(row: ReservationDbRow): Reservation {
  return {
    id: row.id,
    serverId: row.server_id,
    venueId: row.venue_id,
    venueName: row.venue_name,
    zoneId: row.zone_id,
    zoneName: row.zone_name,
    licensePlate: row.license_plate,
    qrToken: row.qr_token,
    startTime: row.start_time,
    hours: row.hours,
    totalNio: row.total_nio,
    status: (row.status as ReservationStatus) || 'ACTIVE',
    syncStatus: (row.sync_status as ReservationSyncStatus) || 'PENDING',
  };
}

async function readCachedVenues(db: SQLite.SQLiteDatabase): Promise<ParkingVenue[]> {
    const venueRows = await db.getAllAsync<VenueDbRow>(
      'SELECT id, name, address, category, lat, lng FROM venues'
    );
    const zoneRows = await db.getAllAsync<ZoneDbRow>(
      `SELECT id, venue_id, name, hourly_rate_nio, available_spots,
              pricing_unit, price_label, is_covered, total_spots
       FROM parking_zones`
    );
  
    const zonesByVenue = new Map<string, ParkingZone[]>();
    for (const row of zoneRows) {
      const list = zonesByVenue.get(row.venue_id) ?? [];
      list.push({
        id: row.id,
        venueId: row.venue_id,
        name: row.name,
        hourlyRateNio: row.hourly_rate_nio,
        availableSpots: row.available_spots,
        pricingUnit: row.pricing_unit === 'flat' ? 'flat' : 'hourly',
        priceLabel: row.price_label ?? undefined,
        isCovered: row.is_covered === 1,
        totalSpots: row.total_spots ?? undefined,
      });
      zonesByVenue.set(row.venue_id, list);
    }
  
    return venueRows.map((v) => ({
      id: v.id,
      name: v.name,
      address: v.address,
      category: normalizeCategory(v.category),
      lat: v.lat,
      lng: v.lng,
      zones: zonesByVenue.get(v.id) ?? [],
    }));
}

export const DatabaseService = {
  async initialize(): Promise<void> {
    await getDatabase();
  },

  async cacheVenuesWithZones(venues: ParkingVenue[]): Promise<void> {
    const db = await getDatabase();
    await runExclusive(() => db.withTransactionAsync(async () => {
      await db.runAsync('DELETE FROM parking_zones');
      await db.runAsync('DELETE FROM venues');

      for (const venue of venues) {
        await db.runAsync(
          `INSERT INTO venues (id, name, address, category, lat, lng)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [venue.id, venue.name, venue.address, venue.category, venue.lat, venue.lng]
        );

        for (const zone of venue.zones) {
          await db.runAsync(
            `INSERT INTO parking_zones (
              id, venue_id, name, hourly_rate_nio, available_spots,
              pricing_unit, price_label, is_covered, total_spots
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              zone.id,
              venue.id,
              zone.name,
              zone.hourlyRateNio,
              zone.availableSpots,
              zone.pricingUnit ?? 'hourly',
              zone.priceLabel ?? `C$${zone.hourlyRateNio}`,
              zone.isCovered ? 1 : 0,
              zone.totalSpots ?? zone.availableSpots,
            ]
          );
        }
      }
    }));
  },

  async getCachedVenues(): Promise<ParkingVenue[]> {
    const db = await getDatabase();
    return runExclusive(() => readCachedVenues(db));
  },

  async saveBookingAndEnqueue(
    encryptedReservation: Reservation,
    queueItem: SyncQueueItem
  ): Promise<void> {
    const db = await getDatabase();
    await runExclusive(() => db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT OR REPLACE INTO reservations (
          id, server_id, venue_id, venue_name, zone_id, zone_name,
          license_plate, qr_token, start_time, hours, total_nio, status, sync_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          encryptedReservation.id,
          encryptedReservation.serverId ?? null,
          encryptedReservation.venueId,
          encryptedReservation.venueName,
          encryptedReservation.zoneId,
          encryptedReservation.zoneName,
          encryptedReservation.licensePlate,
          encryptedReservation.qrToken,
          encryptedReservation.startTime,
          encryptedReservation.hours,
          encryptedReservation.totalNio,
          encryptedReservation.status,
          encryptedReservation.syncStatus,
        ]
      );

      await db.runAsync(
        `UPDATE parking_zones
         SET available_spots = MAX(0, available_spots - 1)
         WHERE id = ?`,
        [encryptedReservation.zoneId]
      );

      await db.runAsync(
        `INSERT INTO sync_queue (id, idempotency_key, action, payload_json, retry_count, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          queueItem.id,
          queueItem.idempotencyKey,
          queueItem.action,
          queueItem.payloadJson,
          queueItem.retryCount,
          queueItem.createdAt,
        ]
      );
    }));
  },

  async cancelBookingAndEnqueue(
    reservationId: string,
    zoneId: string,
    queueItem: SyncQueueItem
  ): Promise<void> {
    const db = await getDatabase();
    await runExclusive(() => db.withTransactionAsync(async () => {
      await db.runAsync(
        `UPDATE reservations
         SET status = 'CANCELLED', sync_status = 'PENDING'
         WHERE id = ?`,
        [reservationId]
      );

      await db.runAsync(
        `UPDATE parking_zones
         SET available_spots = CASE
           WHEN total_spots IS NOT NULL THEN MIN(total_spots, available_spots + 1)
           ELSE available_spots + 1
         END
         WHERE id = ?`,
        [zoneId]
      );

      await db.runAsync(
        `INSERT INTO sync_queue (id, idempotency_key, action, payload_json, retry_count, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          queueItem.id,
          queueItem.idempotencyKey,
          queueItem.action,
          queueItem.payloadJson,
          queueItem.retryCount,
          queueItem.createdAt,
        ]
      );
    }));
  },

  async getRawReservations(): Promise<Reservation[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<ReservationDbRow>(
      `SELECT id, server_id, venue_id, venue_name, zone_id, zone_name,
              license_plate, qr_token, start_time, hours, total_nio, status, sync_status
       FROM reservations
       ORDER BY start_time DESC`
    );
    return rows.map(mapReservationRow);
  },

  async getRawReservationById(id: string): Promise<Reservation | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<ReservationDbRow>(
      `SELECT id, server_id, venue_id, venue_name, zone_id, zone_name,
              license_plate, qr_token, start_time, hours, total_nio, status, sync_status
       FROM reservations
       WHERE id = ?`,
      [id]
    );
    return row ? mapReservationRow(row) : null;
  },

  async getRawReservationAuditRows(): Promise<RawEncryptedReservationRecord[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<ReservationDbRow>(
      `SELECT id, venue_name, status, sync_status, license_plate, qr_token
       FROM reservations
       ORDER BY start_time DESC`
    );
    return rows.map((row) => ({
      id: row.id,
      venueName: row.venue_name,
      status: (row.status as ReservationStatus) || 'ACTIVE',
      syncStatus: (row.sync_status as ReservationSyncStatus) || 'PENDING',
      rawLicensePlate: row.license_plate,
      rawQrToken: row.qr_token,
    }));
  },

  async setReservationServerId(
    localId: string,
    serverId: string,
    encryptedQrToken?: string
  ): Promise<void> {
    const db = await getDatabase();
    if (encryptedQrToken) {
      await db.runAsync(
        `UPDATE reservations SET server_id = ?, qr_token = ? WHERE id = ?`,
        [serverId, encryptedQrToken, localId]
      );
      return;
    }
    await db.runAsync(`UPDATE reservations SET server_id = ? WHERE id = ?`, [
      serverId,
      localId,
    ]);
  },

  async markReservationSynced(
    localId: string,
    serverId?: string,
    encryptedQrToken?: string
  ): Promise<void> {
    const db = await getDatabase();
    if (serverId && encryptedQrToken) {
      await db.runAsync(
        `UPDATE reservations
         SET sync_status = 'SYNCED', server_id = ?, qr_token = ?
         WHERE id = ?`,
        [serverId, encryptedQrToken, localId]
      );
      return;
    }

    if (serverId) {
      await db.runAsync(
        `UPDATE reservations
         SET sync_status = 'SYNCED', server_id = ?
         WHERE id = ?`,
        [serverId, localId]
      );
      return;
    }

    await db.runAsync(
      `UPDATE reservations SET sync_status = 'SYNCED' WHERE id = ?`,
      [localId]
    );
  },

  async reconcileSyncedReservations(encryptedServerReservations: Reservation[]): Promise<void> {
    const db = await getDatabase();
    await runExclusive(() => db.withTransactionAsync(async () => {
      const pendingRows = await db.getAllAsync<{ id: string; server_id: string | null }>(
        `SELECT id, server_id FROM reservations WHERE sync_status = 'PENDING'`
      );
      const pendingServerIds = new Set(
        pendingRows.map((r) => r.server_id).filter((id): id is string => Boolean(id))
      );
      const pendingLocalIds = new Set(pendingRows.map((r) => r.id));

      // Never bulk-delete local SYNCED tickets: an empty or reset server must not wipe
      // the driver's passes. Upsert what the server knows and keep everything else.
      for (const res of encryptedServerReservations) {
        const targetServerId = res.serverId ?? res.id;
        if (pendingServerIds.has(targetServerId) || pendingLocalIds.has(res.id)) {
          continue;
        }

        const existing = await db.getFirstAsync<{ id: string }>(
          `SELECT id FROM reservations WHERE server_id = ? OR id = ? LIMIT 1`,
          [targetServerId, res.id]
        );

        if (existing) {
          await db.runAsync(
            `UPDATE reservations
             SET server_id = ?, status = ?, hours = ?, total_nio = ?, start_time = ?, sync_status = 'SYNCED'
             WHERE id = ?`,
            [targetServerId, res.status, res.hours, res.totalNio, res.startTime, existing.id]
          );
          continue;
        }

        await db.runAsync(
          `INSERT INTO reservations (
            id, server_id, venue_id, venue_name, zone_id, zone_name,
            license_plate, qr_token, start_time, hours, total_nio, status, sync_status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'SYNCED')`,
          [
            res.id,
            targetServerId,
            res.venueId,
            res.venueName,
            res.zoneId,
            res.zoneName,
            res.licensePlate,
            res.qrToken,
            res.startTime,
            res.hours,
            res.totalNio,
            res.status,
          ]
        );
      }
    }));
  },

  async enqueueSyncItem(item: SyncQueueItem): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT INTO sync_queue (id, idempotency_key, action, payload_json, retry_count, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        item.id,
        item.idempotencyKey,
        item.action,
        item.payloadJson,
        item.retryCount,
        item.createdAt,
      ]
    );
  },

  async getSyncQueueFifo(): Promise<SyncQueueItem[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<SyncQueueDbRow>(
      `SELECT id, idempotency_key, action, payload_json, retry_count, created_at
       FROM sync_queue
       ORDER BY created_at ASC, rowid ASC`
    );
    return rows.map((row) => ({
      id: row.id,
      idempotencyKey: row.idempotency_key,
      action: row.action as SyncAction,
      payloadJson: row.payload_json,
      retryCount: row.retry_count,
      createdAt: row.created_at,
    }));
  },

  async removeSyncQueueItem(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM sync_queue WHERE id = ?', [id]);
  },

  async incrementSyncRetryCount(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      'UPDATE sync_queue SET retry_count = retry_count + 1 WHERE id = ?',
      [id]
    );
  },

  async getPendingSyncCount(): Promise<number> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM sync_queue'
    );
    return row?.count ?? 0;
  },

  async clearUserSessionData(): Promise<void> {
    const db = await getDatabase();
    await runExclusive(() => db.withTransactionAsync(async () => {
      await db.runAsync('DELETE FROM sync_queue');
      await db.runAsync('DELETE FROM reservations');
    }));
  },
};
