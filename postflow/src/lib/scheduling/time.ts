import { DateTime } from "luxon";

/** Convert a wall-clock time in a zone to a UTC instant. DST-safe; rejects nonexistent local times. */
export function localToUtc(isoLocal: string, zone: string): Date {
  const dt = DateTime.fromISO(isoLocal, { zone });
  if (!dt.isValid) throw new Error(`Invalid time "${isoLocal}" in ${zone}`);
  // Spring-forward gap: luxon shifts the time; detect and reject so users aren't surprised.
  if (dt.toFormat("yyyy-MM-dd'T'HH:mm") !== DateTime.fromISO(isoLocal).toFormat("yyyy-MM-dd'T'HH:mm"))
    throw new Error(`${isoLocal} does not exist in ${zone} (DST gap)`);
  return dt.toUTC().toJSDate();
}
export function utcToLocal(d: Date, zone: string): string {
  return DateTime.fromJSDate(d, { zone }).toFormat("yyyy-MM-dd'T'HH:mm");
}
export function greeting(now: Date, zone: string, name: string): string {
  const h = DateTime.fromJSDate(now, { zone }).hour;
  return `Good ${h < 12 ? "morning" : h < 18 ? "afternoon" : "evening"}, ${name}`;
}
