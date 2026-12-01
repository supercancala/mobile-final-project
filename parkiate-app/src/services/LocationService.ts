import * as Location from 'expo-location';
import { Coordinates } from '../models';

export const MANAGUA_FALLBACK_COORDS: Coordinates = {
  lat: 12.1149,
  lng: -86.2362,
};

const EARTH_RADIUS_KM = 6371;
const LOCATION_TIMEOUT_MS = 4000;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

export const LocationService = {
  calculateDistanceKm,

  async getCurrentCoordinates(): Promise<Coordinates & { isFallback: boolean }> {
    try {
      const existing = await Location.getForegroundPermissionsAsync();
      let status = existing.status;

      if (status !== Location.PermissionStatus.GRANTED) {
        const requested = await Location.requestForegroundPermissionsAsync();
        status = requested.status;
      }

      if (status !== Location.PermissionStatus.GRANTED) {
        return { ...MANAGUA_FALLBACK_COORDS, isFallback: true };
      }

      const lastKnown = await Location.getLastKnownPositionAsync({
        maxAge: 120_000,
      });

      if (lastKnown) {
        return {
          lat: lastKnown.coords.latitude,
          lng: lastKnown.coords.longitude,
          isFallback: false,
        };
      }

      let timeoutId: ReturnType<typeof setTimeout> | undefined;
      try {
        const position = await Promise.race([
          Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          }),
          new Promise<null>((resolve) => {
            timeoutId = setTimeout(() => resolve(null), LOCATION_TIMEOUT_MS);
          }),
        ]);

        if (position) {
          return {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            isFallback: false,
          };
        }
      } finally {
        if (timeoutId !== undefined) {
          clearTimeout(timeoutId);
        }
      }

      return { ...MANAGUA_FALLBACK_COORDS, isFallback: true };
    } catch {
      return { ...MANAGUA_FALLBACK_COORDS, isFallback: true };
    }
  },
};
