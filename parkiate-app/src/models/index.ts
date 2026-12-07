export type VenueCategory = 'ALL' | 'MALL' | 'EVENT' | 'UNIVERSITY';

export interface ParkingZone {
  id: string;
  venueId: string;
  name: string;
  hourlyRateNio: number;
  availableSpots: number;
  pricingUnit?: 'hourly' | 'flat';
  priceLabel?: string;
  isCovered?: boolean;
  totalSpots?: number;
}

export interface ParkingVenue {
  id: string;
  name: string;
  address: string;
  category: VenueCategory;
  lat: number;
  lng: number;
  distanceKm?: number;
  zones: ParkingZone[];
}

export type ReservationStatus = 'ACTIVE' | 'CANCELLED' | 'PAST';
export type ReservationSyncStatus = 'SYNCED' | 'PENDING';

export interface Reservation {
  id: string;
  venueId: string;
  venueName: string;
  zoneId: string;
  zoneName: string;
  licensePlate: string;
  qrToken: string;
  startTime: string;
  hours: number;
  totalNio: number;
  status: ReservationStatus;
  syncStatus: ReservationSyncStatus;
  serverId?: string | null;
}

export type SyncAction = 'CREATE_BOOKING' | 'CANCEL_BOOKING';

export interface SyncQueueItem {
  id: string;
  idempotencyKey: string;
  action: SyncAction;
  payloadJson: string;
  retryCount: number;
  createdAt: string;
}

export type ScreenStatus = 'LOADING' | 'SUCCESS' | 'ERROR' | 'OFFLINE';

export interface ScreenState<T> {
  status: ScreenStatus;
  data: T;
  error?: string;
  pendingSyncCount: number;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  termsAccepted: boolean;
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface CreateReservationInput {
  venueId: string;
  venueName: string;
  zoneId: string;
  zoneName: string;
  licensePlate: string;
  hours: number;
  /** ISO timestamp of when the stay begins; defaults to now. */
  startTime?: string;
  hourlyRateNio: number;
  pricingUnit?: 'hourly' | 'flat';
}

export interface RawEncryptedReservationRecord {
  id: string;
  venueName: string;
  status: ReservationStatus;
  syncStatus: ReservationSyncStatus;
  rawLicensePlate: string;
  rawQrToken: string;
}

export interface EncryptedAuditSnapshot {
  keystoreAvailable: boolean;
  hasJwtToken: boolean;
  hasAesKey: boolean;
  aesAlgorithm: string;
  rawReservations: RawEncryptedReservationRecord[];
  pendingSyncCount: number;
}
