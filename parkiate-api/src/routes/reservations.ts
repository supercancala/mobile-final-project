import { Router, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db, ParkingZoneRow, ReservationRow } from '../db';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';

const router = Router();

interface JoinedReservationRow extends ReservationRow {
  venue_name: string;
  venue_address: string;
  zone_name: string;
  price_label: string;
}

interface ReservationDto {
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
  startTime: string;
  createdAt: string;
  updatedAt: string;
}

interface CreateReservationBody {
  venueId?: unknown;
  zoneId?: unknown;
  licensePlate?: unknown;
  hours?: unknown;
  startTime?: unknown;
}

function mapReservation(row: JoinedReservationRow): ReservationDto {
  return {
    id: row.id,
    userId: row.user_id,
    venueId: row.venue_id,
    venueName: row.venue_name,
    venueAddress: row.venue_address,
    zoneId: row.zone_id,
    zoneName: row.zone_name,
    priceLabel: row.price_label,
    licensePlate: row.license_plate,
    hours: row.hours,
    totalCost: row.total_cost,
    currency: row.currency,
    status: row.status,
    passToken: row.pass_token,
    idempotencyKey: row.idempotency_key,
    startTime: row.start_time ?? row.created_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function getReservationById(id: string): JoinedReservationRow | undefined {
  return db
    .prepare(
      `SELECT r.*, v.name AS venue_name, v.address AS venue_address,
              z.name AS zone_name, z.price_label AS price_label
       FROM reservations r
       JOIN venues v ON v.id = r.venue_id
       JOIN parking_zones z ON z.id = r.zone_id
       WHERE r.id = ?`
    )
    .get(id) as JoinedReservationRow | undefined;
}

function getReservationByIdempotencyKey(key: string): JoinedReservationRow | undefined {
  return db
    .prepare(
      `SELECT r.*, v.name AS venue_name, v.address AS venue_address,
              z.name AS zone_name, z.price_label AS price_label
       FROM reservations r
       JOIN venues v ON v.id = r.venue_id
       JOIN parking_zones z ON z.id = r.zone_id
       WHERE r.idempotency_key = ?`
    )
    .get(key) as JoinedReservationRow | undefined;
}

router.use(requireAuth);

router.get('/', (req: AuthenticatedRequest, res: Response): void => {
  try {
    const userId = req.user!.userId;
    const rows = db
      .prepare(
        `SELECT r.*, v.name AS venue_name, v.address AS venue_address,
                z.name AS zone_name, z.price_label AS price_label
         FROM reservations r
         JOIN venues v ON v.id = r.venue_id
         JOIN parking_zones z ON z.id = r.zone_id
         WHERE r.user_id = ?
         ORDER BY r.created_at DESC`
      )
      .all(userId) as JoinedReservationRow[];

    res.status(200).json({ reservations: rows.map(mapReservation) });
  } catch (error) {
    console.error('[SYNC/API] Fetch reservations error:', error);
    res.status(500).json({ error: 'Failed to retrieve reservations.' });
  }
});

router.post('/', (req: AuthenticatedRequest, res: Response): void => {
  const userId = req.user!.userId;
  const rawIdempotencyKey = req.header('Idempotency-Key');
  const idempotencyKey =
    typeof rawIdempotencyKey === 'string' && rawIdempotencyKey.trim().length > 0
      ? rawIdempotencyKey.trim()
      : null;

  try {
    if (idempotencyKey) {
      const existing = getReservationByIdempotencyKey(idempotencyKey);
      if (existing) {
        if (existing.user_id !== userId) {
          res.status(409).json({ error: 'Idempotency-Key conflict with another account.' });
          return;
        }
        res.status(200).json({
          reservation: mapReservation(existing),
          idempotentReplay: true,
        });
        return;
      }
    }

    const body = (req.body ?? {}) as CreateReservationBody;
    const zoneId = typeof body.zoneId === 'string' ? body.zoneId.trim() : '';
    const requestedVenueId =
      typeof body.venueId === 'string' ? body.venueId.trim() : undefined;
    const licensePlate =
      typeof body.licensePlate === 'string'
        ? body.licensePlate.trim().toUpperCase().replace(/[^A-Z0-9- ]/g, '')
        : '';
    const hoursRaw = typeof body.hours === 'number' ? body.hours : Number(body.hours ?? 1);
    const hours = Number.isInteger(hoursRaw) && hoursRaw >= 1 && hoursRaw <= 24 ? hoursRaw : 0;

    let startTime = new Date().toISOString();
    if (body.startTime !== undefined && body.startTime !== null) {
      const parsed = typeof body.startTime === 'string' ? new Date(body.startTime) : null;
      if (!parsed || Number.isNaN(parsed.getTime())) {
        res.status(400).json({ error: 'startTime must be a valid ISO date.' });
        return;
      }
      const now = Date.now();
      // Allow a day of slack back: queued offline bookings may sync later than their chosen time.
      if (parsed.getTime() < now - 24 * 60 * 60 * 1000) {
        res.status(400).json({ error: 'startTime is too far in the past.' });
        return;
      }
      if (parsed.getTime() > now + 31 * 24 * 60 * 60 * 1000) {
        res.status(400).json({ error: 'startTime is too far in the future.' });
        return;
      }
      startTime = parsed.toISOString();
    }

    if (!zoneId) {
      res.status(400).json({ error: 'zoneId is required.' });
      return;
    }

    if (licensePlate.length < 2 || licensePlate.length > 16) {
      res.status(400).json({ error: 'A valid licensePlate (2-16 characters) is required.' });
      return;
    }

    if (hours === 0) {
      res.status(400).json({ error: 'hours must be an integer between 1 and 24.' });
      return;
    }

    type TxResult =
      | { outcome: 'not_found' }
      | { outcome: 'venue_mismatch' }
      | { outcome: 'no_spots' }
      | { outcome: 'replay'; row: JoinedReservationRow }
      | { outcome: 'created'; row: JoinedReservationRow };

    const executeBooking = db.transaction((): TxResult => {
      if (idempotencyKey) {
        const existingInTx = getReservationByIdempotencyKey(idempotencyKey);
        if (existingInTx) {
          return { outcome: 'replay', row: existingInTx };
        }
      }

      const zone = db
        .prepare('SELECT * FROM parking_zones WHERE id = ?')
        .get(zoneId) as ParkingZoneRow | undefined;

      if (!zone) {
        return { outcome: 'not_found' };
      }

      if (requestedVenueId && zone.venue_id !== requestedVenueId) {
        return { outcome: 'venue_mismatch' };
      }

      const decrementResult = db
        .prepare(
          `UPDATE parking_zones
           SET available_spots = available_spots - 1
           WHERE id = ? AND available_spots > 0`
        )
        .run(zone.id);

      if (decrementResult.changes === 0) {
        return { outcome: 'no_spots' };
      }

      const totalCost =
        zone.pricing_unit === 'hourly' ? zone.price_amount * hours : zone.price_amount;
      const reservationId = uuidv4();
      const passToken = `PKT-${uuidv4()}`;
      const now = new Date().toISOString();

      db.prepare(
        `INSERT INTO reservations (
          id, user_id, venue_id, zone_id, license_plate, hours, total_cost,
          currency, status, pass_token, idempotency_key, start_time, created_at, updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, 'C$', 'active', ?, ?, ?, ?, ?)`
      ).run(
        reservationId,
        userId,
        zone.venue_id,
        zone.id,
        licensePlate,
        hours,
        totalCost,
        passToken,
        idempotencyKey,
        startTime,
        now,
        now
      );

      const created = getReservationById(reservationId)!;
      return { outcome: 'created', row: created };
    });

    const result = executeBooking();

    if (result.outcome === 'not_found') {
      res.status(404).json({ error: 'Parking zone not found.' });
      return;
    }

    if (result.outcome === 'venue_mismatch') {
      res.status(400).json({ error: 'zoneId does not belong to the specified venueId.' });
      return;
    }

    if (result.outcome === 'no_spots') {
      res.status(409).json({ error: 'No available spots remaining in this parking zone.' });
      return;
    }

    if (result.outcome === 'replay') {
      if (result.row.user_id !== userId) {
        res.status(409).json({ error: 'Idempotency-Key conflict with another account.' });
        return;
      }
      res.status(200).json({
        reservation: mapReservation(result.row),
        idempotentReplay: true,
      });
      return;
    }

    res.status(201).json({
      reservation: mapReservation(result.row),
      idempotentReplay: false,
    });
  } catch (error) {
    console.error('[SYNC/API] Create reservation error:', error);
    res.status(500).json({ error: 'Failed to create reservation.' });
  }
});

router.patch('/:id/cancel', (req: AuthenticatedRequest, res: Response): void => {
  const userId = req.user!.userId;
  const reservationId = req.params.id;

  try {
    type CancelResult =
      | { outcome: 'not_found' }
      | { outcome: 'already_cancelled'; row: JoinedReservationRow }
      | { outcome: 'cancelled'; row: JoinedReservationRow };

    const executeCancel = db.transaction((): CancelResult => {
      const existing = db
        .prepare('SELECT * FROM reservations WHERE id = ? AND user_id = ?')
        .get(reservationId, userId) as ReservationRow | undefined;

      if (!existing) {
        return { outcome: 'not_found' };
      }

      if (existing.status === 'cancelled') {
        const joined = getReservationById(existing.id)!;
        return { outcome: 'already_cancelled', row: joined };
      }

      const now = new Date().toISOString();
      db.prepare(
        `UPDATE reservations
         SET status = 'cancelled', updated_at = ?
         WHERE id = ? AND user_id = ?`
      ).run(now, existing.id, userId);

      db.prepare(
        `UPDATE parking_zones
         SET available_spots = MIN(total_spots, available_spots + 1)
         WHERE id = ?`
      ).run(existing.zone_id);

      const updated = getReservationById(existing.id)!;
      return { outcome: 'cancelled', row: updated };
    });

    const result = executeCancel();

    if (result.outcome === 'not_found') {
      res.status(404).json({ error: 'Reservation not found.' });
      return;
    }

    res.status(200).json({
      reservation: mapReservation(result.row),
      alreadyCancelled: result.outcome === 'already_cancelled',
    });
  } catch (error) {
    console.error('[SYNC/API] Cancel reservation error:', error);
    res.status(500).json({ error: 'Failed to cancel reservation.' });
  }
});

export default router;
