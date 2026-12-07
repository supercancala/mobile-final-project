import * as Crypto from 'expo-crypto';
import {
  Coordinates,
  CreateReservationInput,
  EncryptedAuditSnapshot,
  ParkingVenue,
  Reservation,
  SyncQueueItem,
} from '../models';
import { DatabaseService } from '../services/DatabaseService';
import { LocationService } from '../services/LocationService';
import { SecurityService } from '../services/SecurityService';
import { FlushSyncResult, SyncService } from '../services/SyncService';

type DataChangeListener = () => void;
const dataListeners = new Set<DataChangeListener>();
let syncBridgeRegistered = false;

function notifyDataChanged(): void {
  for (const listener of dataListeners) {
    try {
      listener();
    } catch {
      // Isolate listener errors
    }
  }
}

function ensureSyncBridge(): void {
  if (syncBridgeRegistered) return;
  syncBridgeRegistered = true;
  SyncService.subscribeSyncCompleted((result) => {
    if (result.syncedCount > 0) {
      notifyDataChanged();
    }
  });
}

export interface VenuesResult {
  venues: ParkingVenue[];
  isOfflineFallback: boolean;
}

export interface ReservationsResult {
  reservations: Reservation[];
  pendingSyncCount: number;
}

function attachDistances(
  venues: ParkingVenue[],
  userCoords?: Coordinates
): ParkingVenue[] {
  if (!userCoords) {
    return venues;
  }

  return venues
    .map((venue) => ({
      ...venue,
      distanceKm: LocationService.calculateDistanceKm(
        userCoords.lat,
        userCoords.lng,
        venue.lat,
        venue.lng
      ),
    }))
    .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
}

function sanitizeLicensePlate(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9- ]/g, '')
    .slice(0, 16);
}

async function decryptReservation(row: Reservation): Promise<Reservation> {
  const [licensePlate, qrToken] = await Promise.all([
    SecurityService.decryptField(row.licensePlate),
    SecurityService.decryptField(row.qrToken),
  ]);

  return {
    ...row,
    licensePlate,
    qrToken,
  };
}

export const ParkingRepository = {
  async getVenues(
    userCoords?: Coordinates,
    signal?: AbortSignal
  ): Promise<VenuesResult> {
    try {
      const online = await SyncService.isOnline();
      if (online) {
        const remoteVenues = await SyncService.fetchVenuesFromApi(signal);
        await DatabaseService.cacheVenuesWithZones(remoteVenues);
        return {
          venues: attachDistances(remoteVenues, userCoords),
          isOfflineFallback: false,
        };
      }
    } catch {
      // Automatic SQLite fallback when network/API fails or aborts
    }

    try {
      const cached = await DatabaseService.getCachedVenues();
      return {
        venues: attachDistances(cached, userCoords),
        isOfflineFallback: true,
      };
    } catch {
      return {
        venues: [],
        isOfflineFallback: true,
      };
    }
  },

  async createReservation(input: CreateReservationInput): Promise<Reservation> {
    const cleanPlate = sanitizeLicensePlate(input.licensePlate);
    if (cleanPlate.length < 2) {
      throw new Error('Please enter a valid license plate (at least 2 characters).');
    }

    const hours = Math.max(1, Math.min(24, Math.floor(input.hours || 1)));
    const totalNio =
      input.pricingUnit === 'flat'
        ? input.hourlyRateNio
        : input.hourlyRateNio * hours;

    const localId = Crypto.randomUUID();
    const idempotencyKey = Crypto.randomUUID();
    const rawQrToken = `PKT-${Crypto.randomUUID()}`;
    const nowIso = new Date().toISOString();
    const requestedStart = input.startTime ? new Date(input.startTime) : null;
    const startIso =
      requestedStart && !Number.isNaN(requestedStart.getTime())
        ? requestedStart.toISOString()
        : nowIso;

    const [encryptedPlate, encryptedQrToken] = await Promise.all([
      SecurityService.encryptField(cleanPlate),
      SecurityService.encryptField(rawQrToken),
    ]);

    const encryptedRecord: Reservation = {
      id: localId,
      serverId: null,
      venueId: input.venueId,
      venueName: input.venueName,
      zoneId: input.zoneId,
      zoneName: input.zoneName,
      licensePlate: encryptedPlate,
      qrToken: encryptedQrToken,
      startTime: startIso,
      hours,
      totalNio,
      status: 'ACTIVE',
      syncStatus: 'PENDING',
    };

    // The outbox payload carries the plate, so it is encrypted at rest like every other sensitive field.
    const encryptedPayload = await SecurityService.encryptField(
      JSON.stringify({
        localReservationId: localId,
        venueId: input.venueId,
        zoneId: input.zoneId,
        licensePlate: cleanPlate,
        hours,
        startTime: startIso,
      })
    );

    const queueItem: SyncQueueItem = {
      id: Crypto.randomUUID(),
      idempotencyKey,
      action: 'CREATE_BOOKING',
      payloadJson: encryptedPayload,
      retryCount: 0,
      createdAt: nowIso,
    };

    await DatabaseService.saveBookingAndEnqueue(encryptedRecord, queueItem);

    // Attempt immediate background sync; never throws if offline
    await SyncService.flushSyncQueue().catch(() => {});
    notifyDataChanged();

    try {
      const refreshed = await DatabaseService.getRawReservationById(localId);
      if (refreshed) {
        return await decryptReservation(refreshed);
      }
    } catch {
      // Fallback to in-memory decrypted representation
    }

    return {
      ...encryptedRecord,
      licensePlate: cleanPlate,
      qrToken: rawQrToken,
    };
  },

  async cancelReservation(id: string): Promise<Reservation | null> {
    try {
      const existing = await DatabaseService.getRawReservationById(id);
      if (!existing) {
        return null;
      }

      if (existing.status === 'CANCELLED') {
        return await decryptReservation(existing);
      }

      const queueItem: SyncQueueItem = {
        id: Crypto.randomUUID(),
        idempotencyKey: Crypto.randomUUID(),
        action: 'CANCEL_BOOKING',
        payloadJson: JSON.stringify({
          reservationId: existing.id,
        }),
        retryCount: 0,
        createdAt: new Date().toISOString(),
      };

      await DatabaseService.cancelBookingAndEnqueue(
        existing.id,
        existing.zoneId,
        queueItem
      );

      await SyncService.flushSyncQueue().catch(() => {});
      notifyDataChanged();

      const updated = await DatabaseService.getRawReservationById(id);
      return updated ? await decryptReservation(updated) : null;
    } catch {
      return null;
    }
  },

  async getReservations(signal?: AbortSignal): Promise<ReservationsResult> {
    try {
      const online = await SyncService.isOnline();
      if (online) {
        await SyncService.flushSyncQueue().catch(() => {});
        const remoteList = await SyncService.fetchReservationsFromApi(signal);

        const encryptedServerRows = await Promise.all(
          remoteList.map(async (item) => {
            const [encryptedPlate, encryptedQr] = await Promise.all([
              SecurityService.encryptField(item.licensePlate),
              SecurityService.encryptField(item.qrToken),
            ]);
            return {
              ...item,
              licensePlate: encryptedPlate,
              qrToken: encryptedQr,
            };
          })
        );

        await DatabaseService.reconcileSyncedReservations(encryptedServerRows);
      }
    } catch {
      // Fall back to local SQLite seamlessly
    }

    try {
      const [rawRows, pendingSyncCount] = await Promise.all([
        DatabaseService.getRawReservations(),
        DatabaseService.getPendingSyncCount(),
      ]);

      const reservations = await Promise.all(rawRows.map(decryptReservation));
      return { reservations, pendingSyncCount };
    } catch {
      return { reservations: [], pendingSyncCount: 0 };
    }
  },

  async getVenueById(
    venueId: string,
    signal?: AbortSignal
  ): Promise<{ venue: ParkingVenue | null; isOfflineFallback: boolean }> {
    const { venues, isOfflineFallback } = await this.getVenues(undefined, signal);
    const match = venues.find((v) => v.id === venueId) ?? null;
    return { venue: match, isOfflineFallback };
  },

  async getReservationById(id: string): Promise<Reservation | null> {
    try {
      const raw = await DatabaseService.getRawReservationById(id);
      if (!raw) return null;
      return await decryptReservation(raw);
    } catch {
      return null;
    }
  },

  async getPendingSyncCount(): Promise<number> {
    try {
      return await DatabaseService.getPendingSyncCount();
    } catch {
      return 0;
    }
  },

  async triggerManualSync(): Promise<FlushSyncResult> {
    const result = await SyncService.flushSyncQueue();
    notifyDataChanged();
    return result;
  },

  async getEncryptedAuditSnapshot(): Promise<EncryptedAuditSnapshot> {
    return SecurityService.getRawEncryptedSnapshot();
  },

  subscribeDataChanged(listener: DataChangeListener): () => void {
    ensureSyncBridge();
    dataListeners.add(listener);
    return () => {
      dataListeners.delete(listener);
    };
  },
};
