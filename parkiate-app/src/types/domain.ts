/**
 * Shared TypeScript domain contracts for Parkiate (COP3655).
 * Strictly pure types; no UI, network, or SQLite side effects.
 */

export type ViewModelState = 'LOADING' | 'SUCCESS' | 'ERROR' | 'OFFLINE';

export interface User {
  id: string;
  email: string;
  name: string;
  termsAccepted: boolean;
}

export interface ParkingZone {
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

export interface Venue {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  category: string;
  currency: string;
  zones: ParkingZone[];
}

export type ReservationStatus = 'active' | 'cancelled';

export interface Reservation {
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
  status: ReservationStatus;
  passToken: string;
  idempotencyKey: string | null;
  createdAt: string;
  updatedAt: string;
}
