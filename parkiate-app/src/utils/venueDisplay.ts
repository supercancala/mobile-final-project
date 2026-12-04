import { ParkingVenue, ParkingZone } from '../models';
import { es, formatCordobas } from '../i18n/es';

export type QuickFilter = 'ALL' | 'AVAILABLE' | 'NEAREST';

/** Pure display helpers: formatting and list ordering only, no I/O. */
export function getLowestRateZone(venue: ParkingVenue): ParkingZone | null {
  if (venue.zones.length === 0) return null;
  return venue.zones.reduce((lowest, zone) =>
    zone.hourlyRateNio < lowest.hourlyRateNio ? zone : lowest
  );
}

export function formatZoneRate(zone: ParkingZone): string {
  if (zone.pricingUnit === 'flat') {
    return `${formatCordobas(zone.hourlyRateNio)} ${es.explore.flatRate}`;
  }
  return `${formatCordobas(zone.hourlyRateNio)}${es.explore.perHour}`;
}

export function getStartingRateLabel(venue: ParkingVenue): string {
  const zone = getLowestRateZone(venue);
  return zone ? `${es.explore.from} ${formatZoneRate(zone)}` : es.explore.noPrice;
}

export function getBasePriceTag(venue: ParkingVenue): string {
  const zone = getLowestRateZone(venue);
  return zone ? formatCordobas(zone.hourlyRateNio) : 'C$--';
}

export function getTotalAvailableSpots(venue: ParkingVenue): number {
  return venue.zones.reduce((sum, zone) => sum + zone.availableSpots, 0);
}

export function formatDistance(distanceKm: number | undefined): string {
  return distanceKm === undefined
    ? es.explore.distanceUnknown
    : `${distanceKm.toFixed(1)} ${es.common.km}`;
}

export function applyQuickFilter(
  venues: ParkingVenue[],
  filter: QuickFilter
): ParkingVenue[] {
  if (filter === 'AVAILABLE') {
    return venues.filter((venue) => getTotalAvailableSpots(venue) > 0);
  }
  if (filter === 'NEAREST') {
    return [...venues].sort(
      (a, b) =>
        (a.distanceKm ?? Number.POSITIVE_INFINITY) -
        (b.distanceKm ?? Number.POSITIVE_INFINITY)
    );
  }
  return venues;
}
