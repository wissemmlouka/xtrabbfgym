/** Tunisia stays on UTC+1 all year. */
export const CLUB_UTC_OFFSET = '+0100';
const OFFSET_MS = 3_600_000;

/** Instant → value of a datetime-local input, in the club's time. */
export const toLocalInput = (instant: string | Date): string =>
  new Date(new Date(instant).getTime() + OFFSET_MS).toISOString().slice(0, 16);

/** Value of a datetime-local input, in the club's time → instant. */
export const fromLocalInput = (value: string): string => new Date(`${value}:00+01:00`).toISOString();

/** Today at the club, moved by a number of days: "2026-12-23". */
export const clubDay = (shift = 0, now = Date.now()): string =>
  new Date(now + OFFSET_MS + shift * 86_400_000).toISOString().slice(0, 10);
