import { afterEach, beforeEach, expect, test } from 'bun:test';
import { house, cleanupTasks } from './fixtures/tasks.ts';
import { userId } from '../server/seed.ts';
import { cribbiler, householdState, readPhoto } from '../server/modules/cribbiler/index.ts';
import { peopleInDb } from '../server/lib/restore.ts';
import { TextNormalization } from '../server/lib/text.ts';
import {
  agenda,
  calendarDays,
  dateKey,
  displayPrefs,
  shiftDay,
  type WallEvent,
} from '../client/src/cribbiler/model.ts';
let previous: string | undefined;
beforeEach(() => {
  previous = process.env.BURROW_WALL_NETS;
  process.env.BURROW_WALL_NETS = '192.0.2.0/24';
});
afterEach(() => {
  cleanupTasks();
  if (previous === undefined) delete process.env.BURROW_WALL_NETS;
  else process.env.BURROW_WALL_NETS = previous;
});
function fixture() {
  const h = house();
  const ask = (
    path: string,
    method = 'GET',
    body?: unknown,
    ip = '192.0.2.150',
    extra: Record<string, string> = {},
  ) =>
    h.app.fetch(
      new Request('http://burrow.local/api/panel/m/cribbiler' + path, {
        method,
        headers: { host: 'burrow.local', 'content-type': 'application/json', ...extra },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
      ip,
    );
  return { ...h, ask };
}
test('empty household reads never insert demo data and preserve the original grocery owner', async () => {
  const h = fixture();
  const first = await (await h.ask('/state')).json();
  expect(first.lists.map((l: any) => l.name)).toEqual(['Groceries']);
  expect(first.items).toEqual([]);
  expect(first.messages).toEqual([]);
  await h.ask('/state');
  expect(h.app.db.query('SELECT count(*) AS n FROM cribbiler_lists').get()).toEqual({ n: 0 });
  expect((await h.ask('/items', 'POST', { list_id: 'household', name: 'Milk' })).status).toBe(200);
  const rows = h.app.db.query('SELECT name,state FROM grocery_items').all();
  expect(rows).toEqual([{ name: 'Milk', state: 'active' }]);
  const item = (await (await h.ask('/state')).json()).items[0];
  await h.ask('/items/' + item.id, 'PATCH', { done: true });
  expect(h.app.db.query('SELECT state FROM grocery_items').get()).toEqual({ state: 'done' });
  await h.ask('/items/' + item.id, 'PATCH', { done: false });
  expect(h.app.db.query('SELECT state FROM grocery_items').get()).toEqual({ state: 'active' });
});
test('household pictures and messages are not readable outside the trusted wall network', async () => {
  const h = fixture();
  await h.ask('/messages','POST',{text:'Private household fixture',strokes:[]});
  expect((await h.ask('/state','GET',undefined,'198.51.100.20')).status).toBe(404);
  expect((await h.ask('/state','GET',undefined,'192.0.2.150',{'x-forwarded-for':'192.0.2.150'})).status).toBe(404);
  const inside = await h.ask('/state');
  expect(inside.status).toBe(200);
  expect((await inside.json()).messages[0].text).toBe('Private household fixture');
});

test('same item can belong to two independent stores and list deletion is scoped', async () => {
  const h = fixture();
  await h.ask('/lists', 'POST', { name: 'Hardware' });
  await h.ask('/lists', 'POST', { name: 'Market' });
  let state = householdState(h.app.db);
  const a = state.lists[1].id,
    b = state.lists[2].id;
  await h.ask('/items', 'POST', { name: 'Batteries', list_id: a });
  await h.ask('/items', 'POST', { name: 'Batteries', list_id: b });
  state = householdState(h.app.db);
  await h.ask('/items/' + state.items.find((i) => i.list_id === a)!.id, 'PATCH', { done: true });
  state = householdState(h.app.db);
  expect(state.items.find((i) => i.list_id === a)!.done).toBe(true);
  expect(state.items.find((i) => i.list_id === b)!.done).toBe(false);
  await h.ask('/lists/' + a, 'DELETE');
  state = householdState(h.app.db);
  expect(state.items.map((i) => i.list_id)).toEqual([b]);
});
test('every wall mutation refuses an untrusted network or forwarded public request without writing', async () => {
  const h = fixture();
  const before = cribbiler.exportContent(h.app.db);
  for (const [path, method, body] of [
    ['/lists', 'POST', { name: 'Store' }],
    ['/items', 'POST', { name: 'Milk', list_id: 'household' }],
    ['/messages', 'POST', { text: 'Hello', strokes: [] }],
    ['/lists/missing', 'DELETE', undefined],
  ] as const) {
    expect((await h.ask(path, method, body, '198.51.100.20')).status).toBe(403);
    expect(
      (await h.ask(path, method, body, '192.0.2.150', { 'x-forwarded-for': '192.0.2.150' })).status,
    ).toBe(404);
  }
  expect(cribbiler.exportContent(h.app.db)).toEqual(before);
});
test('text and six-color drawings persist; malformed strokes cannot partially write', async () => {
  const h = fixture();
  expect(
    (
      await h.ask('/messages', 'POST', {
        text: 'A household note',
        strokes: [
          {
            color: 'purple',
            points: [
              [0, 0],
              [1000, 1000],
            ],
          },
        ],
      })
    ).status,
  ).toBe(200);
  expect(
    (
      await h.ask('/messages', 'POST', {
        text: 'Bad drawing',
        strokes: [{ color: 'red', points: [[1001, 0]] }],
      })
    ).status,
  ).toBe(400);
  expect(householdState(h.app.db).messages).toHaveLength(1);
  expect(householdState(h.app.db).messages[0].strokes[0].color).toBe('purple');
  expect(h.app.db.query("SELECT count(*) AS n FROM audit_log WHERE action LIKE 'cribbiler.%'").get()).toEqual(
    { n: 1 },
  );
});
test('parent settings require a parent; member and anonymous requests cannot edit identity or shortcuts', async () => {
  const h = fixture(),
    body = {
      profiles: [{ user_id: userId('Nora'), display_name: 'N', initial: 'N', photo: null, sort: 0 }],
      quick: { kitchen: ['light.kitchen'] },
    };
  expect((await h.call('Nora', '/api/m/cribbiler/settings', 'PUT', body)).status).toBe(403);
  const plain = new Request('http://burrow.local/api/m/cribbiler/settings', {
    method: 'PUT',
    headers: { host: 'burrow.local', 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  expect((await h.app.fetch(plain, '192.0.2.150')).status).toBe(401);
  expect((await h.call('Alex', '/api/m/cribbiler/settings', 'PUT', body)).status).toBe(200);
  expect(householdState(h.app.db).profiles[0].display_name).toBe('N');
  expect(
    (
      await h.call('Alex', '/api/m/cribbiler/settings', 'PUT', {
        ...body,
        quick: { kitchen: ['light.a', 'light.b', 'light.c'] },
      })
    ).status,
  ).toBe(400);
  expect(householdState(h.app.db).quick).toEqual(body.quick);
});
test('profile photos require matching magic bytes and stay outside account credentials', () => {
  expect(readPhoto(null)).toBeNull();
  expect(() =>
    readPhoto('data:image/png;base64,' + Buffer.from('<svg onload="x()"/>').toString('base64')),
  ).toThrow();
  expect(() => readPhoto('https://example.com/a.jpg')).toThrow();
  const jpeg = 'data:image/jpeg;base64,' + Buffer.from([255, 216, 255, 217]).toString('base64');
  expect(readPhoto(jpeg)).toBe(jpeg);
});
test('household export restores all owned rows, references people by name and rolls back malformed data', async () => {
  const h = fixture();
  await h.ask('/lists', 'POST', { name: 'Store' });
  const list = householdState(h.app.db).lists[1];
  await h.ask('/items', 'POST', { name: 'Paper', list_id: list.id });
  await h.ask('/messages', 'POST', { text: 'Saved note', strokes: [] });
  await h.call('Alex', '/api/m/cribbiler/settings', 'PUT', {
    profiles: [{ user_id: userId('Nora'), initial: 'N', photo: null, sort: 0 }],
    quick: { kitchen: ['light.kitchen'] },
  });
  const exported = cribbiler.exportContent(h.app.db),
    target = fixture();
  cribbiler.restore!(target.app.db, exported, peopleInDb(target.app.db), new TextNormalization());
  expect(cribbiler.exportContent(target.app.db)).toEqual(exported);
  const broken = JSON.parse(exported[0].content!);
  broken.items[0].list_id = 'missing';
  const refused = fixture();
  expect(() =>
    cribbiler.restore!(
      refused.app.db,
      [{ path: exported[0].path, content: JSON.stringify(broken) }],
      peopleInDb(refused.app.db),
      new TextNormalization(),
    ),
  ).toThrow();
  expect(refused.app.db.query('SELECT count(*) AS n FROM cribbiler_lists').get()).toEqual({ n: 0 });
});
function event(id: string, start: string, end: string): WallEvent {
  return {
    id,
    feed: 'family',
    title: id,
    all_day: false,
    start,
    end,
    start_date: null,
    end_date: null,
    days: [start.slice(0, 10)],
    start_label: null,
    end_label: null,
  };
}
test('current is start-inclusive/end-exclusive, overlaps choose earliest ending, and next is capped at 24 hours', () => {
  const at = Date.parse('2026-12-04T12:00:00Z');
  const a = event('a', '2026-12-04T12:00:00Z', '2026-12-04T13:00:00Z'),
    b = event('b', '2026-12-04T11:00:00Z', '2026-12-04T12:30:00Z'),
    next = event('next', '2026-12-05T12:00:00Z', '2026-12-05T13:00:00Z');
  expect(agenda([a, b, next], at).current?.id).toBe('b');
  expect(agenda([a], Date.parse(a.end!)).current).toBeNull();
  expect(agenda([next], at).next?.id).toBe('next');
  expect(agenda([next], at - 1).next).toBeNull();
  expect(agenda([], at)).toEqual({ current: null, next: null });
});
test('all-day calendar boundaries use the house timezone, including DST days', () => {
  const all = {
    ...event('birthday', '', ''),
    all_day: true,
    start: null,
    end: null,
    start_date: '2026-03-08',
    end_date: '2026-03-09',
    days: ['2026-03-08'],
  };
  expect(agenda([all], Date.parse('2026-03-09T03:59:59Z'), 'America/New_York').current?.id).toBe('birthday');
  expect(agenda([all], Date.parse('2026-03-09T04:00:00Z'), 'America/New_York').current).toBeNull();
  expect(dateKey(new Date('2026-12-05T01:00:00Z'), 'America/New_York')).toBe('2026-12-04');
});
test('calendar grids cover complete weeks and display preferences reject unknown palettes', () => {
  expect(calendarDays('2026-02-18', 'month')).toHaveLength(28);
  expect(calendarDays('2026-08-15', 'month')).toHaveLength(42);
  expect(calendarDays('2026-12-04', 'week')).toHaveLength(7);
  expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01');
  expect(displayPrefs({ palette: 'made-up', taskEvery: 2 }).palette).toBe('evergreen');
  expect(displayPrefs({ taskEvery: 2 }).taskEvery).toBe(5);
  expect(displayPrefs({ idle: null, taskEvery: '' })).toMatchObject({ idle: 120, taskEvery: 5 });
});
