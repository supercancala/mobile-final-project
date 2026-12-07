/** Pure helpers for choosing when a reservation starts (15-minute slots, up to 14 days ahead). */
export const SLOT_MINUTES = 15;
export const MAX_DAYS_AHEAD = 14;
const SLOT_MS = SLOT_MINUTES * 60 * 1000;

export function nextSlot(from: Date = new Date()): Date {
  return new Date(Math.ceil(from.getTime() / SLOT_MS) * SLOT_MS);
}

export function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

/** Day options from today, each with its own midnight. */
export function getDayOptions(now: Date = new Date()): Date[] {
  const today = startOfDay(now);
  return Array.from({ length: MAX_DAYS_AHEAD + 1 }, (_, i) => addDays(today, i));
}

export function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** Keeps the time of day of `current` but moves it onto `day`; clamps to the earliest allowed slot. */
export function withDay(current: Date, day: Date, now: Date = new Date()): Date {
  const next = new Date(day);
  next.setHours(current.getHours(), current.getMinutes(), 0, 0);
  const min = nextSlot(now);
  return next.getTime() < min.getTime() ? min : next;
}

/** Moves by whole slots, never earlier than the next slot and never beyond the horizon. */
export function shiftSlots(current: Date, slots: number, now: Date = new Date()): Date {
  const next = new Date(current.getTime() + slots * SLOT_MS);
  const min = nextSlot(now);
  const max = addDays(startOfDay(now), MAX_DAYS_AHEAD + 1).getTime() - SLOT_MS;
  if (next.getTime() < min.getTime()) return min;
  if (next.getTime() > max) return new Date(max);
  return next;
}

export function isStartTimeValid(value: Date, now: Date = new Date()): boolean {
  // One slot of grace so a form left open for a few minutes still confirms.
  return value.getTime() >= now.getTime() - SLOT_MS && value.getTime() <= addDays(now, MAX_DAYS_AHEAD + 1).getTime();
}
