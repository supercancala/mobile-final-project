import { ImageSourcePropType } from 'react-native';

/**
 * Venue photos, keyed by the venue id the API returns.
 * To change a photo, replace the file in /assets/venues with the SAME name
 * (1200x800 JPG recommended). To add a venue, drop its photo there and add a line below.
 */
const VENUE_IMAGES: Record<string, ImageSourcePropType> = {
  'venue-galerias': require('../../assets/venues/venue-galerias.jpg'),
  'venue-metrocentro': require('../../assets/venues/venue-metrocentro.jpg'),
  'venue-polideportivo': require('../../assets/venues/venue-polideportivo.jpg'),
  'venue-estadio': require('../../assets/venues/venue-estadio.jpg'),
  'venue-uam': require('../../assets/venues/venue-uam.jpg'),
};

export function getVenueImage(venueId: string): ImageSourcePropType | null {
  return VENUE_IMAGES[venueId] ?? null;
}
