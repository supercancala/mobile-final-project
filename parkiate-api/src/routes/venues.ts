import { Router, Request, Response } from 'express';
import { db, ParkingZoneRow, VenueRow } from '../db';

const router = Router();

interface ZoneDto {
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

interface VenueDto {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  category: string;
  currency: string;
  zones: ZoneDto[];
}

router.get('/', (_req: Request, res: Response): void => {
  try {
    const venues = db
      .prepare('SELECT id, name, address, latitude, longitude, category, currency FROM venues')
      .all() as VenueRow[];

    const zones = db
      .prepare(
        `SELECT id, venue_id, name, price_amount, pricing_unit, price_label, is_covered, total_spots, available_spots
         FROM parking_zones`
      )
      .all() as ParkingZoneRow[];

    const zonesByVenue = new Map<string, ZoneDto[]>();
    for (const z of zones) {
      const list = zonesByVenue.get(z.venue_id) ?? [];
      list.push({
        id: z.id,
        venueId: z.venue_id,
        name: z.name,
        priceAmount: z.price_amount,
        pricingUnit: z.pricing_unit,
        priceLabel: z.price_label,
        isCovered: Boolean(z.is_covered),
        totalSpots: z.total_spots,
        availableSpots: z.available_spots,
      });
      zonesByVenue.set(z.venue_id, list);
    }

    const result: VenueDto[] = venues.map((v) => ({
      id: v.id,
      name: v.name,
      address: v.address,
      latitude: v.latitude,
      longitude: v.longitude,
      category: v.category,
      currency: v.currency,
      zones: zonesByVenue.get(v.id) ?? [],
    }));

    res.status(200).json({ venues: result });
  } catch (error) {
    console.error('[SYNC/API] Fetch venues error:', error);
    res.status(500).json({ error: 'Failed to retrieve parking venues.' });
  }
});

export default router;
