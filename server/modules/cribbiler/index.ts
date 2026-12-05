import type { DB } from '../../db.ts';
import type { Actor } from '../../auth.ts';
import { audit } from '../../audit.ts';
import { badRequest, forbidden, json, matchPath, notFound } from '../../lib/http.ts';
import { inNets } from '../../lib/nets.ts';
import { rid, now } from '../../lib/ids.ts';
import { namePeople } from '../../lib/guests.ts';
import { fileText, remapUser, validIso } from '../../lib/restore.ts';
import type { BurrowModule, PanelApiCtx } from '../../module.ts';
import type {
  DisplayPerson,
  HouseholdMessage,
  HouseholdSettings,
  HouseholdState,
  InkStroke,
  ShoppingItem,
  ShoppingList,
} from '../../../shared/cribbiler.ts';

const WALL = { kind: 'anon', scopes: [] } as const satisfies Actor;
const FILE = 'cribbiler/household.json';
const SCHEMA = `
CREATE TABLE cribbiler_lists(id TEXT PRIMARY KEY, name TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE cribbiler_items(id TEXT PRIMARY KEY, list_id TEXT NOT NULL REFERENCES cribbiler_lists(id) ON DELETE CASCADE, name TEXT NOT NULL, done INTEGER NOT NULL CHECK(done IN (0,1)), created_at TEXT NOT NULL);
CREATE TABLE cribbiler_messages(id TEXT PRIMARY KEY, text TEXT NOT NULL, strokes TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE cribbiler_profiles(user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, initial TEXT NOT NULL, photo TEXT, sort INTEGER NOT NULL, display_name TEXT NOT NULL DEFAULT '');
CREATE TABLE cribbiler_quick(room TEXT PRIMARY KEY, devices TEXT NOT NULL);
`;
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw badRequest('An object is required.');
  return value as Record<string, unknown>;
}
function title(value: unknown, max = 100): string {
  if (typeof value !== 'string' || !value.trim() || value.length > max || /[\x00-\x1f\x7f]/.test(value))
    throw badRequest(`Use a title of 1–${max} characters.`);
  return value.trim();
}
function id(value: unknown): string {
  if (typeof value !== 'string' || !/^[\w-]{1,90}$/.test(value)) throw badRequest('Invalid identifier.');
  return value;
}
export function readStrokes(value: unknown): InkStroke[] {
  if (!Array.isArray(value) || value.length > 200)
    throw badRequest('A drawing can contain up to 200 strokes.');
  let points = 0;
  return value.map((raw) => {
    const stroke = object(raw);
    if (
      !['black', 'blue', 'green', 'red', 'purple', 'orange'].includes(String(stroke.color)) ||
      !Array.isArray(stroke.points) ||
      stroke.points.length < 1
    )
      throw badRequest('Invalid drawing stroke.');
    points += stroke.points.length;
    if (points > 6000) throw badRequest('This drawing is full.');
    const coordinates = stroke.points.map((point) => {
      if (
        !Array.isArray(point) ||
        point.length !== 2 ||
        point.some((n) => typeof n !== 'number' || !Number.isFinite(n) || n < 0 || n > 1000)
      )
        throw badRequest('Invalid drawing coordinates.');
      return [point[0], point[1]] as [number, number];
    });
    return { color: stroke.color as InkStroke['color'], points: coordinates };
  });
}
export function readPhoto(value: unknown): string | null {
  if (value === null || value === '') return null;
  if (typeof value !== 'string' || value.length > 90_000)
    throw badRequest('Choose a smaller household picture.');
  const match = /^data:image\/(jpeg|png);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) throw badRequest('Household pictures must be JPEG or PNG.');
  const bytes = Buffer.from(match[2]!, 'base64');
  if (bytes.toString('base64') !== match[2]) throw badRequest('Invalid picture encoding.');
  const magic =
    match[1] === 'jpeg'
      ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
      : bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (!magic) throw badRequest('Picture contents do not match its type.');
  return value;
}
function profiles(db: DB): DisplayPerson[] {
  // guests: already filters guests: display profile SQL excludes guests and disabled accounts.
  return db
    .query<
      DisplayPerson,
      []
    >(`SELECT p.* FROM cribbiler_profiles p JOIN users u ON u.id=p.user_id WHERE u.role<>'guest' AND u.disabled_at IS NULL ORDER BY p.sort,p.user_id`)
    .all();
}
function quick(db: DB): Record<string, string[]> {
  return Object.fromEntries(
    db
      .query<{ room: string; devices: string }, []>('SELECT * FROM cribbiler_quick ORDER BY room')
      .all()
      .map((row) => [row.room, JSON.parse(row.devices)]),
  );
}
export function householdState(db: DB): HouseholdState {
  // guests: filtered by helper: SQL excludes guests, then namePeople names the roster for the wall.
  const people = db
    .query<
      { id: string; name: string; role: string },
      []
    >("SELECT id,name,role FROM users WHERE role<>'guest' AND disabled_at IS NULL ORDER BY sort,name")
    .all();
  const legacy = db
    .query<
      { id: string; name: string; state: string; created_at: string },
      []
    >("SELECT id,name,state,created_at FROM grocery_items ORDER BY (state='active') DESC,created_at DESC,id LIMIT 200")
    .all();
  return {
    profiles: profiles(db),
    quick: quick(db),
    people: namePeople(db, people, '').map((p) => ({ id: p.id, name: p.name, parent: p.role === 'admin' })),
    lists: [
      { id: 'household', name: 'Groceries', created_at: '2000-01-01T00:00:00.000Z' },
      ...db.query<ShoppingList, []>('SELECT * FROM cribbiler_lists ORDER BY created_at,id').all(),
    ],
    items: [
      ...legacy.map((p) => ({
        id: p.id,
        name: p.name,
        done: p.state !== 'active',
        created_at: p.created_at,
        list_id: 'household',
      })),
      ...db
        .query<Omit<ShoppingItem, 'done'> & { done: number }, []>(
          'SELECT * FROM cribbiler_items ORDER BY created_at,id',
        )
        .all()
        .map((p) => ({ ...p, done: !!p.done })),
    ],
    messages: db
      .query<Omit<HouseholdMessage, 'strokes'> & { strokes: string }, []>(
        'SELECT * FROM cribbiler_messages ORDER BY created_at DESC,id',
      )
      .all()
      .map((p) => ({ ...p, strokes: JSON.parse(p.strokes) })),
  };
}
function readSettings(db: DB, raw: unknown, restoring = false): HouseholdSettings {
  const body = object(raw);
  if (!Array.isArray(body.profiles) || body.profiles.length > 64)
    throw badRequest('Invalid household profiles.');
  const seen = new Set<string>();
  const settings: HouseholdSettings = { profiles: [], quick: {} };
  for (const rawProfile of body.profiles) {
    const p = object(rawProfile),
      user_id = id(p.user_id);
    // guests: already filters guests: only active family profiles may be managed; restore preserves historical references.
    if (
      seen.has(user_id) ||
      !db
        .query(
          'SELECT 1 FROM users WHERE id=?' + (restoring ? '' : " AND role<>'guest' AND disabled_at IS NULL"),
        )
        .get(user_id)
    )
      throw badRequest('Choose an existing family member.');
    seen.add(user_id);
    if (
      typeof p.initial !== 'string' ||
      [...p.initial].length > 2 ||
      /[\x00-\x1f]/.test(p.initial) ||
      !Number.isInteger(p.sort) ||
      Number(p.sort) < 0 ||
      Number(p.sort) > 1000
    )
      throw badRequest('Invalid person initial or order.');
    const display_name =
      p.display_name === undefined || p.display_name === '' ? '' : title(p.display_name, 50);
    settings.profiles.push({
      user_id,
      display_name,
      initial: p.initial.trim().toUpperCase(),
      photo: readPhoto(p.photo),
      sort: Number(p.sort),
    });
  }
  const rooms = object(body.quick);
  if (Object.keys(rooms).length > 100) throw badRequest('Too many room shortcuts.');
  for (const [room, devices] of Object.entries(rooms)) {
    if (
      !room ||
      ['__proto__', 'constructor', 'prototype'].includes(room) ||
      room.length > 100 ||
      !Array.isArray(devices) ||
      devices.length > 2 ||
      devices.some((value) => typeof value !== 'string' || !/^[a-z_]+\.[a-z0-9_]+$/.test(value))
    )
      throw badRequest('Choose at most two devices per room.');
    settings.quick[room] = [...new Set(devices)] as string[];
  }
  return settings;
}
function saveSettings(db: DB, settings: HouseholdSettings) {
  db.query('DELETE FROM cribbiler_profiles').run();
  db.query('DELETE FROM cribbiler_quick').run();
  for (const p of settings.profiles)
    db.query('INSERT INTO cribbiler_profiles VALUES(?,?,?,?,?)').run(
      p.user_id,
      p.initial,
      p.photo,
      p.sort,
      p.display_name ?? '',
    );
  for (const [room, devices] of Object.entries(settings.quick))
    db.query('INSERT INTO cribbiler_quick VALUES(?,?)').run(room, JSON.stringify(devices));
}
function cap(db: DB, table: string, max: number) {
  if (Number(db.query<{ n: number }, []>(`SELECT count(*) AS n FROM ${table}`).get()!.n) >= max)
    throw badRequest('This board is full. Remove an old item first.');
}
async function panelApi(ctx: PanelApiCtx): Promise<Response | null> {
  const { db, method, subPath } = ctx;
  if (method === 'GET' && subPath === '/state') {
    // This payload includes household messages and pictures, like the original wall's wider photo reads.
    if (!inNets(ctx.ip, process.env.BURROW_WALL_NETS)) throw notFound('No such panel route.');
    return json(householdState(db));
  }
  if (!['POST', 'PATCH', 'DELETE'].includes(method)) return null;
  if (!inNets(ctx.ip, process.env.BURROW_WALL_NETS))
    throw forbidden('Changes are available only on the trusted wall network.');
  const body = method === 'DELETE' ? {} : object(await ctx.body());
  const list = matchPath('/lists/:id', subPath),
    item = matchPath('/items/:id', subPath),
    message = matchPath('/messages/:id', subPath);
  db.transaction(() => {
    if (subPath === '/lists' && method === 'POST') {
      cap(db, 'cribbiler_lists', 32);
      const name = title(body.name, 45);
      if (db.query('SELECT 1 FROM cribbiler_lists WHERE lower(name)=lower(?)').get(name))
        throw badRequest('A list with that name already exists.');
      db.query('INSERT INTO cribbiler_lists VALUES(?,?,?)').run(rid('cbl'), name, now());
    } else if (list && ['PATCH', 'DELETE'].includes(method)) {
      if (!db.query('SELECT 1 FROM cribbiler_lists WHERE id=?').get(list.id!))
        throw notFound('No such editable list.');
      if (method === 'DELETE') db.query('DELETE FROM cribbiler_lists WHERE id=?').run(list.id!);
      else {
        const name = title(body.name, 45);
        if (
          db.query('SELECT 1 FROM cribbiler_lists WHERE lower(name)=lower(?) AND id<>?').get(name, list.id!)
        )
          throw badRequest('A list with that name already exists.');
        db.query('UPDATE cribbiler_lists SET name=? WHERE id=?').run(name, list.id!);
      }
    } else if (subPath === '/items' && method === 'POST') {
      const list_id = id(body.list_id),
        name = title(body.name);
      if (list_id === 'household') {
        const normalized = name.toLowerCase().replace(/\s+/g, ' ');
        if (!db.query("SELECT 1 FROM grocery_items WHERE norm_name=? AND state='active'").get(normalized)) {
          db.query(
            "INSERT INTO grocery_items(id,name,norm_name,state,created_at) VALUES(?,?,?,'active',?)",
          ).run(rid('gri'), name, normalized, now());
        }
      } else {
        if (!db.query('SELECT 1 FROM cribbiler_lists WHERE id=?').get(list_id))
          throw notFound('No such list.');
        cap(db, 'cribbiler_items', 2000);
        db.query('INSERT INTO cribbiler_items VALUES(?,?,?,0,?)').run(rid('cbi'), list_id, name, now());
      }
    } else if (item && ['PATCH', 'DELETE'].includes(method)) {
      const legacy = db.query('SELECT 1 FROM grocery_items WHERE id=?').get(item.id!);
      if (!legacy && !db.query('SELECT 1 FROM cribbiler_items WHERE id=?').get(item.id!))
        throw notFound('No such shopping item.');
      if (method === 'DELETE') {
        // Preserve canonical grocery history and requester rows instead of erasing them.
        if (legacy)
          db.query("UPDATE grocery_items SET state='done',resolved_at=? WHERE id=?").run(now(), item.id!);
        else db.query('DELETE FROM cribbiler_items WHERE id=?').run(item.id!);
      } else {
        if (body.name !== undefined)
          db.query(
            `UPDATE ${legacy ? 'grocery_items' : 'cribbiler_items'} SET name=?${legacy ? ',norm_name=?' : ''} WHERE id=?`,
          ).run(
            ...(legacy
              ? [title(body.name), title(body.name).toLowerCase().replace(/\s+/g, ' '), item.id!]
              : [title(body.name), item.id!]),
          );
        if (body.done !== undefined) {
          if (typeof body.done !== 'boolean') throw badRequest('Completion must be true or false.');
          if (legacy)
            db.query('UPDATE grocery_items SET state=?,resolved_at=? WHERE id=?').run(
              body.done ? 'done' : 'active',
              body.done ? now() : null,
              item.id!,
            );
          else db.query('UPDATE cribbiler_items SET done=? WHERE id=?').run(Number(body.done), item.id!);
        }
      }
    } else if (subPath === '/messages' && method === 'POST') {
      cap(db, 'cribbiler_messages', 100);
      if (typeof body.text !== 'string' || body.text.length > 1000)
        throw badRequest('Messages can contain up to 1000 characters.');
      const strokes = readStrokes(body.strokes);
      if (!body.text.trim() && !strokes.length) throw badRequest('Write or draw a message first.');
      db.query('INSERT INTO cribbiler_messages VALUES(?,?,?,?)').run(
        rid('cbm'),
        body.text.trim(),
        JSON.stringify(strokes),
        now(),
      );
    } else if (message && method === 'DELETE') {
      if (!db.query('SELECT 1 FROM cribbiler_messages WHERE id=?').get(message.id!))
        throw notFound('No such message.');
      db.query('DELETE FROM cribbiler_messages WHERE id=?').run(message.id!);
    } else throw notFound('No such wall action.');
    audit(db, WALL, `cribbiler.wall.${method.toLowerCase()}`, subPath, {});
  }).immediate();
  return json(householdState(db));
}
export const cribbiler: BurrowModule = {
  id: 'cribbiler',
  title: 'Cribbiler',
  nav: { label: 'Cribbiler', glyph: '⌂', href: '/panel/cribbiler', order: 11 },
  migrations: [{ name: 'cribbiler/001_household', sql: SCHEMA }],
  routes: [
    {
      method: 'GET',
      path: '/settings',
      scope: 'cribbiler:read',
      admin: true,
      handler: (ctx) => ({ profiles: profiles(ctx.db), quick: quick(ctx.db) }),
    },
    {
      method: 'PUT',
      path: '/settings',
      scope: 'cribbiler:write',
      admin: true,
      handler: async (ctx) => {
        const settings = readSettings(ctx.db, await ctx.body());
        ctx.db
          .transaction(() => {
            saveSettings(ctx.db, settings);
            audit(ctx.db, ctx.actor, 'cribbiler.settings', 'household', {});
          })
          .immediate();
        return settings;
      },
    },
  ],
  widget: (ctx) => ({
    messages: Number(
      ctx.db.query<{ n: number }, []>('SELECT count(*) AS n FROM cribbiler_messages').get()!.n,
    ),
  }),
  panelApi,
  exportContent(db) {
    const lists = db.query('SELECT * FROM cribbiler_lists ORDER BY id').all();
    const items = db.query('SELECT * FROM cribbiler_items ORDER BY id').all();
    const messages = db.query('SELECT * FROM cribbiler_messages ORDER BY id').all();
    // guests: export/restore/migration: durable references use the export's person-name mapping.
    const profiles = db
      .query(
        'SELECT u.name AS user,p.initial,p.photo,p.sort,p.display_name FROM cribbiler_profiles p JOIN users u ON u.id=p.user_id ORDER BY u.name',
      )
      .all();
    return [
      {
        path: FILE,
        content:
          JSON.stringify({ version: 1, lists, items, messages, profiles, quick: quick(db) }, null, 2) + '\n',
      },
    ];
  },
  restore(db, files, people) {
    if (!files.length) return;
    if (files.length !== 1 || files[0]?.path !== FILE) throw new Error('Unexpected Cribbiler export file.');
    const parsed = object(JSON.parse(fileText(files, FILE)!));
    if (
      parsed.version !== 1 ||
      !Array.isArray(parsed.lists) ||
      !Array.isArray(parsed.items) ||
      !Array.isArray(parsed.messages) ||
      !Array.isArray(parsed.profiles) ||
      parsed.lists.length > 32 ||
      parsed.items.length > 2000 ||
      parsed.messages.length > 100
    )
      throw new Error('Invalid Cribbiler export.');
    db.transaction(() => {
      const settings = readSettings(
        db,
        {
          profiles: (parsed.profiles as unknown[]).map((raw: unknown) => {
            const p = object(raw);
            return { ...p, user_id: remapUser(people, p.user as string, FILE) };
          }),
          quick: parsed.quick,
        },
        true,
      );
      for (const raw of parsed.lists as unknown[]) {
        const p = object(raw);
        if (!validIso(p.created_at)) throw badRequest('Invalid saved date.');
        db.query('INSERT INTO cribbiler_lists VALUES(?,?,?)').run(
          id(p.id),
          title(p.name, 45),
          p.created_at as string,
        );
      }
      for (const raw of parsed.items as unknown[]) {
        const p = object(raw);
        if (!validIso(p.created_at) || typeof p.done !== 'number' || ![0, 1].includes(p.done))
          throw badRequest('Invalid saved item.');
        db.query('INSERT INTO cribbiler_items VALUES(?,?,?,?,?)').run(
          id(p.id),
          id(p.list_id),
          title(p.name),
          Number(p.done),
          p.created_at as string,
        );
      }
      for (const raw of parsed.messages as unknown[]) {
        const p = object(raw);
        if (
          typeof p.text !== 'string' ||
          p.text.length > 1000 ||
          !validIso(p.created_at) ||
          typeof p.strokes !== 'string'
        )
          throw badRequest('Invalid saved message.');
        const strokes = readStrokes(JSON.parse(p.strokes));
        db.query('INSERT INTO cribbiler_messages VALUES(?,?,?,?)').run(
          id(p.id),
          p.text,
          JSON.stringify(strokes),
          p.created_at as string,
        );
      }
      saveSettings(db, settings);
    }).immediate();
  },
};
