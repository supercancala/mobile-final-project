import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import { AppState, NativeModules } from 'react-native';
import {
  ParkingVenue,
  ParkingZone,
  Reservation,
  ReservationStatus,
  VenueCategory,
} from '../models';
import { DatabaseService } from './DatabaseService';
import { SecurityService } from './SecurityService';

const DEFAULT_API_URL = 'http://localhost:3000';
const API_PORT = 3000;
const REQUEST_TIMEOUT_MS = 5000;

/**
 * In dev, the app is loaded from Metro running on the dev machine, so the
 * bundle URL's host IS the dev machine's current LAN IP. Reuse it for the API
 * so nothing needs reconfiguring when the WiFi network changes.
 */
function getDevServerHost(): string | null {
  try {
    const scriptURL: string | undefined = NativeModules.SourceCode?.scriptURL;
    const match = scriptURL?.match(/^https?:\/\/([^:/]+)/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

export function getApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (configured && configured.length > 0) {
    return configured.replace(/\/+$/, '');
  }
  const host = getDevServerHost();
  return host ? `http://${host}:${API_PORT}` : DEFAULT_API_URL;
}

export interface ConnectivityStatus {
  isOnline: boolean;
  forceOffline: boolean;
}

type ConnectivityListener = (status: ConnectivityStatus) => void;
type SyncListener = (result: FlushSyncResult) => void;

interface ApiZoneDto {
  id: string;
  venueId: string;
  name: string;
  priceAmount: number;
  pricingUnit: 'hourly' | 'flat';
  priceLabel: string;
  isCovered: boolean;
  totalSpots: number;
  availableSpots: number;
}

interface ApiVenueDto {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  category: string;
  currency: string;
  zones: ApiZoneDto[];
}

export interface ApiReservationDto {
  id: string;
  userId: string;
  venueId: string;
  venueName: string;
  venueAddress: string;
  zoneId: string;
  zoneName: string;
  priceLabel: string;
  licensePlate: string;
  hours: number;
  totalCost: number;
  currency: string;
  status: 'active' | 'cancelled';
  passToken: string;
  idempotencyKey: string | null;
  startTime?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FlushSyncResult {
  syncedCount: number;
  remainingCount: number;
  skippedOffline: boolean;
}

let forceOfflineState = false;
let netInfoConnected = true;
const listeners = new Set<ConnectivityListener>();
const syncListeners = new Set<SyncListener>();
let activeFlushPromise: Promise<FlushSyncResult> | null = null;
let netInfoInitialized = false;
let netInfoUnsubscribe: (() => void) | null = null;
let appStateSubscription: { remove: () => void } | null = null;

// The phone can have a network yet still be unable to reach the API (server
// stopped, stale tunnel URL...). Track that so the UI reports "offline" honestly.
const PROBE_INTERVAL_MS = 6000;
let serverReachable = true;
let probeTimer: ReturnType<typeof setInterval> | null = null;

function isEffectivelyOnline(): boolean {
  return !forceOfflineState && netInfoConnected && serverReachable;
}

function stopServerProbe(): void {
  if (probeTimer) {
    clearInterval(probeTimer);
    probeTimer = null;
  }
}

function startServerProbe(): void {
  if (probeTimer || listeners.size === 0) return;
  probeTimer = setInterval(() => {
    // A successful (or any HTTP) response flips serverReachable back to true.
    void fetchWithTimeout(`${getApiBaseUrl()}/health`, { method: 'GET' }).catch(() => {});
  }, PROBE_INTERVAL_MS);
}

function setServerReachable(next: boolean): void {
  if (serverReachable === next) return;
  serverReachable = next;
  emitConnectivity();
  if (next) {
    stopServerProbe();
    void SyncService.flushSyncQueue();
  } else {
    startServerProbe();
  }
}

function mapApiCategory(raw: string): VenueCategory {
  const normalized = raw.toLowerCase();
  if (normalized === 'shopping' || normalized === 'mall') return 'MALL';
  if (normalized === 'venue' || normalized === 'event') return 'EVENT';
  if (normalized === 'university') return 'UNIVERSITY';
  return 'ALL';
}

function mapApiVenue(dto: ApiVenueDto): ParkingVenue {
  const zones: ParkingZone[] = (dto.zones ?? []).map((z) => ({
    id: z.id,
    venueId: z.venueId,
    name: z.name,
    hourlyRateNio: z.priceAmount,
    availableSpots: z.availableSpots,
    pricingUnit: z.pricingUnit,
    priceLabel: z.priceLabel,
    isCovered: z.isCovered,
    totalSpots: z.totalSpots,
  }));

  return {
    id: dto.id,
    name: dto.name,
    address: dto.address,
    category: mapApiCategory(dto.category),
    lat: dto.latitude,
    lng: dto.longitude,
    zones,
  };
}

function mapApiReservationStatus(status: 'active' | 'cancelled'): ReservationStatus {
  return status === 'cancelled' ? 'CANCELLED' : 'ACTIVE';
}

export function mapApiReservationToDomain(dto: ApiReservationDto): Reservation {
  return {
    id: dto.id,
    serverId: dto.id,
    venueId: dto.venueId,
    venueName: dto.venueName,
    zoneId: dto.zoneId,
    zoneName: dto.zoneName,
    licensePlate: dto.licensePlate,
    qrToken: dto.passToken,
    startTime: dto.startTime ?? dto.createdAt,
    hours: dto.hours,
    totalNio: dto.totalCost,
    status: mapApiReservationStatus(dto.status),
    syncStatus: 'SYNCED',
  };
}

function isNetStateConnected(state: NetInfoState): boolean {
  return Boolean(state.isConnected) && state.isInternetReachable !== false;
}

function emitConnectivity(): void {
  const snapshot: ConnectivityStatus = {
    isOnline: isEffectivelyOnline(),
    forceOffline: forceOfflineState,
  };
  for (const listener of listeners) {
    try {
      listener(snapshot);
    } catch {
      // Prevent listener error from breaking broadcast
    }
  }
}

function ensureNetInfoBridge(): void {
  if (netInfoInitialized) return;
  netInfoInitialized = true;

  netInfoUnsubscribe = NetInfo.addEventListener((state) => {
    const wasOnline = isEffectivelyOnline();
    const wasConnected = netInfoConnected;
    netInfoConnected = isNetStateConnected(state);
    if (netInfoConnected && !wasConnected) {
      // Network just came back: be optimistic, the next request re-verifies the API.
      serverReachable = true;
      stopServerProbe();
    }
    const nowOnline = isEffectivelyOnline();
    emitConnectivity();

    if (!wasOnline && nowOnline) {
      void SyncService.flushSyncQueue();
    }
  });
}

/** Backgrounding: stop polling; foregrounding: re-verify the link and flush the outbox. */
function startAppStateBridge(): void {
  if (appStateSubscription) return;
  appStateSubscription = AppState.addEventListener('change', (next) => {
    if (next !== 'active') {
      stopServerProbe();
      return;
    }
    void NetInfo.fetch()
      .then((state) => {
        netInfoConnected = isNetStateConnected(state);
        // Optimistic: the next request re-verifies the API and flips this back if needed.
        serverReachable = true;
        emitConnectivity();
        if (isEffectivelyOnline()) {
          void SyncService.flushSyncQueue();
        }
      })
      .catch(() => {});
  });
}

/** Releases every native subscription once nothing is listening (screen/app teardown). */
function teardownConnectivityBridges(): void {
  stopServerProbe();
  appStateSubscription?.remove();
  appStateSubscription = null;
  netInfoUnsubscribe?.();
  netInfoUnsubscribe = null;
  netInfoInitialized = false;
}

export async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  externalSignal?: AbortSignal
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  const onExternalAbort = () => {
    controller.abort();
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    // Any HTTP answer (even 4xx/5xx) proves the server is reachable.
    setServerReachable(true);
    return response;
  } catch (error) {
    // Ignore aborts caused by the caller leaving the screen; those say nothing about the server.
    if (!externalSignal?.aborted) {
      setServerReachable(false);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

interface CreateBookingPayload {
  localReservationId: string;
  venueId: string;
  zoneId: string;
  licensePlate: string;
  hours: number;
  startTime?: string;
}

interface CancelBookingPayload {
  reservationId: string;
}

export const SyncService = {
  getForceOffline(): boolean {
    return forceOfflineState;
  },

  setForceOffline(forceOffline: boolean): void {
    const wasOnline = isEffectivelyOnline();
    forceOfflineState = forceOffline;
    emitConnectivity();

    if (!wasOnline && !forceOfflineState) {
      void this.isOnline().then((online) => {
        if (online) {
          void this.flushSyncQueue();
        }
      });
    }
  },

  async isOnline(): Promise<boolean> {
    if (forceOfflineState) {
      return false;
    }
    try {
      const state = await NetInfo.fetch();
      netInfoConnected = isNetStateConnected(state);
      return netInfoConnected && serverReachable;
    } catch {
      return false;
    }
  },

  subscribeConnectivity(listener: ConnectivityListener): () => void {
    ensureNetInfoBridge();
    startAppStateBridge();
    listeners.add(listener);
    if (!serverReachable) startServerProbe();

    void NetInfo.fetch()
      .then((state) => {
        netInfoConnected = isNetStateConnected(state);
        listener({
          isOnline: isEffectivelyOnline(),
          forceOffline: forceOfflineState,
        });
      })
      .catch(() => {
        listener({
          isOnline: false,
          forceOffline: forceOfflineState,
        });
      });

    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) teardownConnectivityBridges();
    };
  },

  async fetchVenuesFromApi(signal?: AbortSignal): Promise<ParkingVenue[]> {
    const res = await fetchWithTimeout(
      `${getApiBaseUrl()}/venues`,
      { method: 'GET', headers: { 'Cache-Control': 'no-cache' } },
      signal
    );

    if (!res.ok) {
      throw new Error(`Venues request failed with status ${res.status}`);
    }

    const body = (await res.json()) as { venues?: ApiVenueDto[] };
    return (body.venues ?? []).map(mapApiVenue);
  },

  async fetchReservationsFromApi(signal?: AbortSignal): Promise<Reservation[]> {
    const jwt = await SecurityService.getJwt();
    if (!jwt) {
      throw new Error('Not authenticated');
    }

    const res = await fetchWithTimeout(
      `${getApiBaseUrl()}/reservations`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${jwt}`,
          'Cache-Control': 'no-cache',
        },
      },
      signal
    );

    if (!res.ok) {
      throw new Error(`Reservations request failed with status ${res.status}`);
    }

    const body = (await res.json()) as { reservations?: ApiReservationDto[] };
    return (body.reservations ?? []).map(mapApiReservationToDomain);
  },

  async flushSyncQueue(): Promise<FlushSyncResult> {
    if (activeFlushPromise) {
      return activeFlushPromise;
    }

    activeFlushPromise = (async (): Promise<FlushSyncResult> => {
      try {
        const online = await this.isOnline();
        if (!online) {
          const remainingCount = await DatabaseService.getPendingSyncCount().catch(() => 0);
          return { syncedCount: 0, remainingCount, skippedOffline: true };
        }

        const jwt = await SecurityService.getJwt();
        if (!jwt) {
          const remainingCount = await DatabaseService.getPendingSyncCount().catch(() => 0);
          return { syncedCount: 0, remainingCount, skippedOffline: false };
        }

        const storedQueue = await DatabaseService.getSyncQueueFifo();
        // Payloads are stored encrypted; legacy plain-JSON rows pass through unchanged.
        const queue = await Promise.all(
          storedQueue.map(async (stored) => ({
            ...stored,
            payloadJson: await SecurityService.decryptField(stored.payloadJson),
          }))
        );
        let syncedCount = 0;

        for (const item of queue) {
          const stillOnline = await this.isOnline();
          if (!stillOnline) {
            break;
          }

          try {
            if (item.action === 'CREATE_BOOKING') {
              const payload = JSON.parse(item.payloadJson) as CreateBookingPayload;
              const response = await fetchWithTimeout(
                `${getApiBaseUrl()}/reservations`,
                {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${jwt}`,
                    'Idempotency-Key': item.idempotencyKey,
                  },
                  body: JSON.stringify({
                    venueId: payload.venueId,
                    zoneId: payload.zoneId,
                    licensePlate: payload.licensePlate,
                    hours: payload.hours,
                    startTime: payload.startTime,
                  }),
                }
              );

              if (response.ok) {
                const body = (await response.json()) as {
                  reservation?: ApiReservationDto;
                };
                const serverRes = body.reservation;
                const encryptedServerQr = serverRes?.passToken
                  ? await SecurityService.encryptField(serverRes.passToken)
                  : undefined;

                const hasLaterCancel = queue.some(
                  (q) =>
                    q.id !== item.id &&
                    q.action === 'CANCEL_BOOKING' &&
                    q.payloadJson.includes(payload.localReservationId)
                );

                if (hasLaterCancel && serverRes?.id) {
                  await DatabaseService.setReservationServerId(
                    payload.localReservationId,
                    serverRes.id,
                    encryptedServerQr
                  );
                } else {
                  await DatabaseService.markReservationSynced(
                    payload.localReservationId,
                    serverRes?.id,
                    encryptedServerQr
                  );
                }
                await DatabaseService.removeSyncQueueItem(item.id);
                syncedCount += 1;
              } else if (response.status >= 400 && response.status < 500 && response.status !== 401 && response.status !== 408 && response.status !== 429) {
                // Non-retryable client error (e.g. 409 no spots remaining) — drop from outbox after marking sync error state or removing
                await DatabaseService.incrementSyncRetryCount(item.id);
              } else {
                await DatabaseService.incrementSyncRetryCount(item.id);
                break;
              }
            } else if (item.action === 'CANCEL_BOOKING') {
              const payload = JSON.parse(item.payloadJson) as CancelBookingPayload;
              const localRow = await DatabaseService.getRawReservationById(
                payload.reservationId
              );
              const targetId = localRow?.serverId || payload.reservationId;

              const response = await fetchWithTimeout(
                `${getApiBaseUrl()}/reservations/${encodeURIComponent(targetId)}/cancel`,
                {
                  method: 'PATCH',
                  headers: {
                    Authorization: `Bearer ${jwt}`,
                    'Idempotency-Key': item.idempotencyKey,
                  },
                }
              );

              if (response.ok || response.status === 404) {
                await DatabaseService.markReservationSynced(payload.reservationId);
                await DatabaseService.removeSyncQueueItem(item.id);
                syncedCount += 1;
              } else {
                await DatabaseService.incrementSyncRetryCount(item.id);
                break;
              }
            }
          } catch {
            // Network timeout / offline drop — keep item in queue and exit cleanly
            await DatabaseService.incrementSyncRetryCount(item.id).catch(() => {});
            break;
          }
        }

        const remainingCount = await DatabaseService.getPendingSyncCount().catch(() => 0);
        const result: FlushSyncResult = { syncedCount, remainingCount, skippedOffline: false };
        for (const sl of syncListeners) {
          try {
            sl(result);
          } catch {
            // Isolate listener errors
          }
        }
        return result;
      } catch {
        const remainingCount = await DatabaseService.getPendingSyncCount().catch(() => 0);
        return { syncedCount: 0, remainingCount, skippedOffline: false };
      } finally {
        activeFlushPromise = null;
      }
    })();

    return activeFlushPromise;
  },

  subscribeSyncCompleted(listener: SyncListener): () => void {
    syncListeners.add(listener);
    return () => {
      syncListeners.delete(listener);
    };
  },
};
