// All math runs in UTC on YYYY-MM-DD strings so the viewer's own time zone can never shift a day.
const DAY_MS = 86_400_000;

export function parseISO(d: string): number {
  const [y, m, day] = d.split('-').map(Number);
  return Date.UTC(y, m - 1, day);
}

export function toISO(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function addDays(d: string, n: number): string {
  return toISO(parseISO(d) + n * DAY_MS);
}

export function dayRange(start: string, end: string): string[] {
  const out: string[] = [];
  if (!start || !end || parseISO(end) < parseISO(start)) return out;
  for (let d = start; parseISO(d) <= parseISO(end); d = addDays(d, 1)) out.push(d);
  return out;
}

export function weekday(d: string): number {
  return new Date(parseISO(d)).getUTCDay();
}

/** Sunday-to-Saturday weeks covering the whole trip, padded at both ends. */
export function calendarWeeks(start: string, end: string): string[][] {
  if (!start || !end) return [];
  const first = addDays(start, -weekday(start));
  const last = addDays(end, 6 - weekday(end));
  const days = dayRange(first, last);
  const weeks: string[][] = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
  return weeks;
}

const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function fmtDay(d: string, withWeekday = true): string {
  const dt = new Date(parseISO(d));
  const s = `${MON[dt.getUTCMonth()]} ${dt.getUTCDate()}`;
  return withWeekday ? `${WD[dt.getUTCDay()]} ${s}` : s;
}

export function fmtTime(t: string | null): string {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${h12} ${suffix}` : `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export const WEEKDAY_LABELS = WD;
