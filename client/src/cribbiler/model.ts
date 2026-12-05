import type { CalendarEvent } from '../api.ts';
export type WallEvent = Omit<CalendarEvent, 'location'> & { location?: string | null };
export type DisplayPrefs = {
  palette: 'evergreen' | 'cool-blue' | 'bright-morning' | 'sunset';
  appearance: 'auto' | 'light' | 'dark';
  idle: number;
  slide: number;
  taskEvery: number;
  taskSeconds: number;
};
export const DEFAULT_PREFS: DisplayPrefs = {
  palette: 'evergreen',
  appearance: 'auto',
  idle: 120,
  slide: 30,
  taskEvery: 5,
  taskSeconds: 12,
};
export const PALETTES = [
  ['evergreen', 'Evergreen'],
  ['cool-blue', 'Cool Blue'],
  ['bright-morning', 'Bright Morning'],
  ['sunset', 'Sunset'],
] as const;
export const SLIDE_INTERVALS = [
  [5, '5 seconds'],
  [15, '15 seconds'],
  [30, '30 seconds'],
  [60, '1 minute'],
  [300, '5 minutes'],
  [900, '15 minutes'],
  [1800, '30 minutes'],
] as const;
export function displayPrefs(raw: unknown): DisplayPrefs {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    palette: PALETTES.some(([key]) => key === p.palette)
      ? (p.palette as DisplayPrefs['palette'])
      : 'evergreen',
    appearance: ['auto', 'light', 'dark'].includes(String(p.appearance))
      ? (p.appearance as DisplayPrefs['appearance'])
      : 'auto',
    idle: typeof p.idle === 'number' && [0, 5, 60, 120, 300, 600].includes(p.idle) ? p.idle : 120,
    slide:
      typeof p.slide === 'number' && SLIDE_INTERVALS.some(([seconds]) => seconds === p.slide) ? p.slide : 30,
    taskEvery: typeof p.taskEvery === 'number' && [0, 3, 5, 10, 20].includes(p.taskEvery) ? p.taskEvery : 5,
    taskSeconds:
      typeof p.taskSeconds === 'number' && [8, 12, 20, 30].includes(p.taskSeconds) ? p.taskSeconds : 12,
  };
}
export function dateKey(value: Date, zone?: string): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(value);
  const at = (key: string) => parts.find((p) => p.type === key)!.value;
  return `${at('year')}-${at('month')}-${at('day')}`;
}
export function shiftDay(day: string, amount: number): string {
  const d = new Date(day + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + amount);
  return d.toISOString().slice(0, 10);
}
export function calendarDays(day: string, view: 'day' | 'week' | 'month'): string[] {
  if (view === 'day') return [day];
  const start = view === 'month' ? day.slice(0, 7) + '-01' : day;
  const from = shiftDay(start, -new Date(start + 'T12:00:00Z').getUTCDay());
  const length =
    view === 'week'
      ? 7
      : Math.ceil(
          (new Date(start + 'T12:00:00Z').getUTCDay() +
            new Date(Number(start.slice(0, 4)), Number(start.slice(5, 7)), 0).getDate()) /
            7,
        ) * 7;
  return Array.from({ length }, (_, i) => shiftDay(from, i));
}
/** Date-only events are evaluated in the server's house zone, not the browser's zone. */
function midnight(day: string, zone: string): number {
  const base = Date.parse(day + 'T00:00:00Z');
  let at = base;
  for (let i = 0; i < 3; i++) {
    const p = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(new Date(at));
    const v = (key: string) => p.find((x) => x.type === key)!.value;
    const represented = Date.parse(
      `${v('year')}-${v('month')}-${v('day')}T${v('hour')}:${v('minute')}:${v('second')}Z`,
    );
    const delta = base - represented;
    if (!delta) break;
    at += delta;
  }
  return at;
}
export function agenda(
  events: readonly WallEvent[],
  at: number,
  zone = 'UTC',
): { current: WallEvent | null; next: WallEvent | null } {
  const spans = events
    .map((event) => ({
      event,
      start:
        event.all_day && event.start_date ? midnight(event.start_date, zone) : Date.parse(event.start ?? ''),
      end: event.all_day && event.end_date ? midnight(event.end_date, zone) : Date.parse(event.end ?? ''),
    }))
    .filter((p) => Number.isFinite(p.start) && Number.isFinite(p.end));
  const current =
    spans
      .filter((p) => p.start <= at && at < p.end)
      .sort(
        (a, b) =>
          Number(a.event.all_day) - Number(b.event.all_day) ||
          a.end - b.end ||
          a.event.id.localeCompare(b.event.id),
      )[0]?.event ?? null;
  const next =
    spans
      .filter((p) => p.start > at && p.start - at <= 86_400_000)
      .sort((a, b) => a.start - b.start || a.event.id.localeCompare(b.event.id))[0]?.event ?? null;
  return { current, next };
}
export function weatherSymbol(condition: string | null | undefined): string {
  const c = (condition ?? '').toLowerCase();
  if (/sleet|hail|ice|freez/.test(c)) return '◊';
  if (/snow/.test(c)) return '❄';
  if (/rain|pour|lightning/.test(c)) return '☂';
  if (/partly/.test(c)) return '⛅';
  if (/cloud|fog/.test(c)) return '☁';
  if (/sun|clear/.test(c)) return '☀';
  return '—';
}
export function deviceType(entity: { entity_id: string; kind: string }): string {
  const domain = entity.entity_id.split('.')[0];
  return domain === 'fan'
    ? 'fans'
    : domain === 'climate'
      ? 'climate'
      : entity.kind === 'light'
        ? 'lights'
        : entity.kind === 'media'
          ? 'media'
          : 'other';
}
