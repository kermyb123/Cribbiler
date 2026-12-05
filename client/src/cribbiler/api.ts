import { api, call } from '../api.ts';
import type { HouseholdSettings, HouseholdState } from '../../../shared/cribbiler.ts';
import type { WallEvent } from './model.ts';
export { api };
export function household(): Promise<HouseholdState> {
  return call('/api/panel/m/cribbiler/state');
}
export function changeHousehold(path: string, method: string, body?: unknown): Promise<HouseholdState> {
  return call('/api/panel/m/cribbiler' + path, {
    method,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}
export function saveHousehold(settings: HouseholdSettings) {
  return call('/api/m/cribbiler/settings', { method: 'PUT', body: JSON.stringify(settings) });
}
export function monthEvents(month: string) {
  return call<{ events: WallEvent[]; tz: string }>(
    `/api/panel/m/calendar/month?month=${encodeURIComponent(month)}`,
  );
}
export function saveEvent(token: string, method: string, body?: unknown, id?: string) {
  return call<{ state: string; words: string; event?: WallEvent }>(
    '/api/panel/m/calendar/wall/events' + (id ? '/' + encodeURIComponent(id) : ''),
    {
      method,
      headers: { 'content-type': 'application/json', 'X-Burrow-Wall-Session': token },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    },
  );
}
