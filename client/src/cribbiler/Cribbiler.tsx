import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { api, changeHousehold, household, monthEvents, saveEvent, saveHousehold } from './api.ts';
import type { Person, MapDevice, TaskItem, TaskInput, PensieveSlide } from '../api.ts';
import type { WallPanel } from '../wall/contract.ts';
import type { HouseholdState, DisplayPerson, InkStroke, ShoppingItem } from '../../../shared/cribbiler.ts';
import { pensieveSrc } from '../pensieve.ts';
import { replaceWallPage } from '../navigation.ts';
import {
  agenda,
  calendarDays,
  dateKey,
  DEFAULT_PREFS,
  deviceType,
  displayPrefs,
  PALETTES,
  SLIDE_INTERVALS,
  shiftDay,
  weatherSymbol,
  type DisplayPrefs,
  type WallEvent,
} from './model.ts';
import { Drawing, Field, InkPicture, Sheet, TouchKeyboard } from './Touch.tsx';
import { MonthCalendar } from './MonthCalendar.tsx';
import { advanceFrame, continueFrame } from './frame.ts';
import './cribbiler.css';

type Page = 'home' | 'calendar' | 'lists' | 'messages' | 'house' | 'settings';
type Modal =
  | 'display'
  | 'message'
  | 'event'
  | 'task'
  | 'shopping'
  | 'stores'
  | 'person'
  | 'pin'
  | 'login'
  | 'devices'
  | 'voice'
  | 'confirm'
  | null;
type EventDraft = {
  id?: string;
  key: string;
  title: string;
  day: string;
  start: string;
  duration: string;
  allDay: boolean;
};
const emptyHouse: HouseholdState = {
  profiles: [],
  quick: {},
  people: [],
  lists: [],
  items: [],
  messages: [],
};
const nav = [
  ['home', 'Home', 'home'],
  ['calendar', 'Calendar', 'cal'],
  ['lists', 'Tasks & shopping', 'list'],
  ['messages', 'Messages', 'note'],
  ['house', 'House', 'light'],
] as const;
const PREF_KEY = 'cribbiler.display.v2';
const hour = (date: Date, zone?: string) =>
  date.toLocaleTimeString('en-US', { timeZone: zone, hour: 'numeric', minute: '2-digit' });
const clockOf = (iso: string | null, zone?: string) =>
  iso
    ? new Date(iso).toLocaleTimeString('en-GB', {
        timeZone: zone,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      })
    : '09:00';
function Icon({ name }: { name: string }) {
  const marks: Record<string, ReactNode> = {
    pause: <path d="M8 4v16M16 4v16" />,
    play: <path d="m8 4 12 8-12 8z" />,
    check: <path d="m4 12 5 5L20 6" />,
    home: <path d="m3 10 9-7 9 7v10H4V10m5 10v-7h6v7" />,
    cal: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="3" />
        <path d="M7 3v4m10-4v4M3 11h18m-14 4h3m4 0h3" />
      </>
    ),
    list: <path d="m3 6 2 2 3-4m3 2h10M3 14l2 2 3-4m3 2h10m-10 6h10" />,
    note: <path d="M20 12v8H4V4h9m0 11 8-8-4-4-8 8-1 5z" />,
    light: (
      <>
        <path d="M8 15a6 6 0 1 1 8 0l-1 3H9zm1 6h6" />
      </>
    ),
    photo: (
      <>
        <rect x="2" y="3" width="20" height="18" rx="3" />
        <circle cx="8" cy="9" r="2" />
        <path d="m3 18 6-5 4 3 4-6 5 7" />
      </>
    ),
    settings: (
      <>
        <path d="M3 6h18M3 12h18M3 18h18" />
        <circle cx="8" cy="6" r="2" />
        <circle cx="16" cy="12" r="2" />
        <circle cx="8" cy="18" r="2" />
      </>
    ),
    mic: (
      <>
        <rect x="9" y="2" width="6" height="13" rx="3" />
        <path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-4 0h8" />
      </>
    ),
  };
  return (
    <svg className="cb-icon" viewBox="0 0 24 24" aria-hidden="true">
      {marks[name] ?? marks.home}
    </svg>
  );
}
export function Cribbiler({
  me,
  onSessionChange,
}: {
  me: Person | null | undefined;
  onSessionChange: () => Promise<unknown>;
}) {
  const [page, setPage] = useState<Page>(() => {
    const p = window.location.hash.slice(1);
    return [...nav.map((n) => n[0]), 'settings'].includes(p) ? (p as Page) : 'home';
  });
  const [modal, setModal] = useState<Modal>(null),
    [section, setSection] = useState('household');
  const [panel, setPanel] = useState<WallPanel | null>(null),
    [data, setData] = useState<HouseholdState>(emptyHouse),
    [events, setEvents] = useState<WallEvent[]>([]);
  const [zone, setZone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone),
    [now, setNow] = useState(new Date());
  const [selected, setSelected] = useState(dateKey(new Date())),
    [view, setView] = useState<'day' | 'week' | 'month'>('day');
  const [prefs, setPrefs] = useState<DisplayPrefs>(() => {
    try {
      return displayPrefs(JSON.parse(localStorage.getItem(PREF_KEY) ?? 'null'));
    } catch {
      return DEFAULT_PREFS;
    }
  });
  const [scale, setScale] = useState(() => Math.min(innerWidth / 1920, innerHeight / 1080));
  const [keyboard, setKeyboard] = useState<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const [busy, setBusy] = useState(false),
    [problem, setProblem] = useState(''),
    [toast, setToast] = useState(''),
    [offline, setOffline] = useState(false);
  const [frame, setFrame] = useState(false),
    [rotation, setRotation] = useState({ index: 0, photos: 0, reminder: false, at: Date.now() });
  const [heldPhoto, setHeldPhoto] = useState<PensieveSlide | null>(null);
  const [listId, setListId] = useState('household'),
    [room, setRoom] = useState('all'),
    [kind, setKind] = useState('all');
  const [noteText, setNoteText] = useState(''),
    [strokes, setStrokes] = useState<InkStroke[]>([]),
    [draw, setDraw] = useState(false);
  const [eventDraft, setEventDraft] = useState<EventDraft>({
    key: '',
    title: '',
    day: selected,
    start: '09:00',
    duration: '60',
    allDay: false,
  });
  const [taskDraft, setTaskDraft] = useState({
    id: '',
    name: '',
    person: '',
    originalPerson: '',
    part: '0',
    frequency: 'daily',
  });
  const [shopDraft, setShopDraft] = useState({ id: '', name: '' }),
    [storeName, setStoreName] = useState('');
  const [profileDraft, setProfileDraft] = useState<DisplayPerson>({
    user_id: '',
    initial: '',
    photo: null,
    sort: 0,
  });
  const [pin, setPin] = useState(''),
    [newPin, setNewPin] = useState(''),
    [pinPerson, setPinPerson] = useState(''),
    [username, setUsername] = useState(''),
    [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState({ title: '', message: '' });
  const confirmAction = useRef<(() => Promise<unknown>) | null>(null),
    afterPin = useRef<((token: string) => Promise<void>) | null>(null);
  const wallTokens = useRef<Record<string, { token: string; until: number }>>({});
  const activity = useRef(Date.now()),
    loadSequence = useRef(0),
    swipe = useRef<{ x: number; y: number } | null>(null),
    roomsRef = useRef<HTMLDivElement>(null);
  const parent = me?.role === 'admin';
  const today = dateKey(now, zone),
    currentAgenda = agenda(events, now.getTime(), zone);
  const profiles = [...data.profiles].sort((a, b) => a.sort - b.sort),
    people = [...data.people]
      .map((p) => ({ ...p, name: profiles.find((q) => q.user_id === p.id)?.display_name || p.name }))
      .sort(
        (a, b) =>
          (profiles.find((p) => p.user_id === a.id)?.sort ?? 1000) -
          (profiles.find((p) => p.user_id === b.id)?.sort ?? 1000),
      );
  const tasks = (panel?.blocks.tasks?.lists ?? []).flatMap((person) =>
      person.items.map((item) => ({
        person: { ...person, name: people.find((p) => p.id === person.id)?.name ?? person.name },
        item,
      })),
    ),
    pending = tasks.filter((t) => !t.item.done);
  const photos = (panel?.blocks.pensieve?.slides ?? []).filter((p) => pensieveSrc(p.src)),
    photo = heldPhoto ?? (photos.length ? photos[rotation.index % photos.length] : null);
  const weather = panel?.blocks.map?.weather,
    forecast = weather?.forecast.find((d) => d.day === today),
    currentWeather = weather?.now;
  const devices = panel?.blocks.map?.devices ?? [],
    rooms = panel?.blocks.map?.floors.flatMap((f) => f.rooms) ?? [];
  const close = () => {
    setModal(null);
    setKeyboard(null);
    setProblem('');
    afterPin.current = null;
    setPin('');
    setNewPin('');
    setPassword('');
    activity.current = Date.now();
  };
  function openFrame() {
    const at = Date.now();
    setHeldPhoto(null);
    setFrame(true);
    setRotation((r) => ({ ...r, at, reminder: false, photos: 0 }));
  }
  function closeFrame() {
    setHeldPhoto(null);
    setFrame(false);
    go('home');
  }
  function togglePhotoHold() {
    if (heldPhoto) {
      const at = Date.now(),
        index = photos.findIndex((p) => p.src === heldPhoto.src);
      setRotation((r) => continueFrame(r, at, index));
      setHeldPhoto(null);
    } else if (photo) setHeldPhoto(photo);
  }
  const go = (next: Page) => {
    setPage(next);
    setModal(null);
    setKeyboard(null);
    activity.current = Date.now();
    replaceWallPage(next);
  };
  const announce = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 4500);
  };
  const refresh = useCallback(async () => {
    const seq = ++loadSequence.current;
    const months = [
      ...new Set([
        selected.slice(0, 7),
        dateKey(new Date(), zone).slice(0, 7),
        shiftDay(dateKey(new Date(), zone), 1).slice(0, 7),
      ]),
    ];
    try {
      const [nextPanel, nextData, ...calendar] = await Promise.all([
        api.panel(),
        household(),
        ...months.map(monthEvents),
      ]);
      if (seq !== loadSequence.current) return;
      setPanel(nextPanel);
      setData(nextData);
      setEvents([...new Map(calendar.flatMap((c) => c.events).map((e) => [e.id, e])).values()]);
      if (calendar[0]?.tz) setZone(calendar[0].tz);
      setOffline(false);
    } catch (error) {
      if (seq === loadSequence.current) {
        setOffline(true);
        setProblem(error instanceof Error ? error.message : 'The house is not responding.');
      }
    }
  }, [selected, zone]);
  useEffect(() => {
    void refresh();
    const timer = setInterval(() => void refresh(), 30_000);
    return () => {
      clearInterval(timer);
      loadSequence.current++;
    };
  }, [refresh]);
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    const resize = () => setScale(Math.min(innerWidth / 1920, innerHeight / 1080));
    document.documentElement.classList.add('cribbiler-doc');
    window.addEventListener('resize', resize);
    return () => {
      clearInterval(timer);
      window.removeEventListener('resize', resize);
      document.documentElement.classList.remove('cribbiler-doc');
    };
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify(prefs));
    } catch {
      /* Device display preferences may be unavailable; household data is server-backed. */
    }
  }, [prefs]);
  useEffect(() => {
    if (
      !frame &&
      !modal &&
      page !== 'settings' &&
      prefs.idle > 0 &&
      now.getTime() - activity.current >= prefs.idle * 1000
    ) {
      openFrame();
    }
  }, [now, frame, modal, page, prefs.idle]);
  useEffect(() => {
    if (!frame) return;
    const at = now.getTime(),
      hasTasks = pending.length > 0,
      held = heldPhoto !== null;
    setRotation((r) => advanceFrame(r, at, prefs, hasTasks, held));
  }, [frame, now, prefs, pending.length, heldPhoto]);
  useEffect(() => {
    if (!heldPhoto || photos.some((p) => p.src === heldPhoto.src)) return;
    const at = Date.now();
    setHeldPhoto(null);
    setRotation((r) => ({ ...r, at }));
  }, [heldPhoto, panel?.blocks.pensieve]);
  async function act(action: () => Promise<unknown>, message = 'Saved', keepOpen = false) {
    if (busy) return;
    setBusy(true);
    setProblem('');
    loadSequence.current++;
    try {
      await action();
      if (!keepOpen) close();
      await refresh();
      announce(message);
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'That change could not be saved.');
      await refresh();
    } finally {
      setBusy(false);
    }
  }
  function confirm(title: string, message: string, action: () => Promise<unknown>) {
    confirmAction.current = action;
    setConfirmation({ title, message });
    setModal('confirm');
    setKeyboard(null);
  }
  function requireParent(action: () => void) {
    if (parent) action();
    else {
      setModal('login');
      setUsername('');
      setPassword('');
      setProblem('Sign in with a parent account to manage this.');
    }
  }
  async function withWall(person: string, action: (token: string) => Promise<void>) {
    const existing = wallTokens.current[person];
    if (existing && existing.until > Date.now()) {
      await act(async () => {
        try {
          await action(existing.token);
        } catch (error) {
          delete wallTokens.current[person];
          throw error;
        }
      }, 'Saved');
      return;
    }
    setPinPerson(person);
    setPin('');
    afterPin.current = action;
    setModal('pin');
    setKeyboard(null);
  }
  function avatar(user: string, name: string) {
    const profile = data.profiles.find((p) => p.user_id === user);
    return (
      <span className="cb-avatar">
        {profile?.photo ? (
          <img src={profile.photo} alt="" />
        ) : (
          <strong>{profile?.initial || [...name.trim()][0]?.toUpperCase() || '?'}</strong>
        )}
      </span>
    );
  }
  function openEvent(event?: WallEvent) {
    const start = clockOf(event?.start ?? null, zone),
      duration =
        event?.start && event.end
          ? Math.max(15, Math.round((Date.parse(event.end) - Date.parse(event.start)) / 60_000))
          : 60;
    setEventDraft({
      id: event?.id,
      key: crypto.randomUUID(),
      title: event?.title ?? '',
      day: event?.start_date ?? (event?.start ? dateKey(new Date(event.start), zone) : selected),
      start,
      duration: String(duration),
      allDay: event?.all_day ?? false,
    });
    setModal('event');
    setProblem('');
  }
  async function commitEvent(remove = false) {
    const person = people.find((p) => p.parent) ?? people[0];
    if (!person) {
      setProblem('Set up household accounts first.');
      return;
    }
    const draft = { ...eventDraft };
    const mins = Number(draft.start.slice(0, 2)) * 60 + Number(draft.start.slice(3));
    const ending = mins + Number(draft.duration);
    if (!remove && !draft.allDay && ending >= 1440) {
      setProblem('Choose an end time before midnight.');
      return;
    }
    const fields = {
      title: draft.title,
      day: draft.day,
      all_day: draft.allDay,
      ...(draft.allDay
        ? { days: 1 }
        : {
            start: draft.start,
            end:
              String(Math.floor(ending / 60)).padStart(2, '0') + ':' + String(ending % 60).padStart(2, '0'),
          }),
    };
    await withWall(person.id, async (token) => {
      const answer = await saveEvent(
        token,
        remove ? 'DELETE' : draft.id ? 'PATCH' : 'POST',
        remove ? undefined : draft.id ? fields : { ...fields, key: draft.key },
        draft.id,
      );
      if (!['saved', 'removed', 'changed'].includes(answer.state)) throw new Error(answer.words);
    });
  }
  const openTask = (person?: string, item?: Omit<TaskItem, 'streak'>) =>
    requireParent(() => {
      setTaskDraft({
        id: item?.id ?? '',
        name: item?.name ?? '',
        person: person ?? people[0]?.id ?? '',
        originalPerson: person ?? people[0]?.id ?? '',
        part: String(
          item?.part === 'morning' ? 1 : item?.part === 'afternoon' ? 2 : item?.part === 'evening' ? 4 : 0,
        ),
        frequency: 'daily',
      });
      setModal('task');
    });
  const toggleTask = (person: string, item: Omit<TaskItem, 'streak'>) => {
    if (item.href) {
      announce('This task is updated by its activity.');
      return;
    }
    void withWall(person, (token) =>
      api
        .tasksWall('/marks', token, 'POST', {
          task_id: item.id,
          day: item.day,
          part: item.part,
          done: !item.done,
        })
        .then(() => {
          void refresh();
          announce('Task updated');
        }),
    ).catch((e) => setProblem(e.message));
  };
  const changePrefs = (key: keyof DisplayPrefs, value: string | number) =>
    setPrefs({ ...prefs, [key]: value });
  const dayEvents = (day: string) =>
    events
      .filter((e) => e.days.includes(day))
      .sort(
        (a, b) =>
          Number(b.all_day) - Number(a.all_day) ||
          (a.start ?? a.start_date ?? '').localeCompare(b.start ?? b.start_date ?? ''),
      );
  const eventClass = (event: WallEvent) =>
    currentAgenda.current?.id === event.id
      ? ' is-current'
      : currentAgenda.next?.id === event.id
        ? ' is-next'
        : '';
  const eventLabel = (event: WallEvent) =>
    event.all_day ? 'All day' : (event.start_label ?? hour(new Date(event.start!), zone));
  const eventRow = (event: WallEvent) => (
    <button
      key={event.id}
      className={'cb-calendar-event' + eventClass(event)}
      onClick={() => openEvent(event)}
    >
      <time>{eventLabel(event)}</time>
      <span>
        <strong>{event.title}</strong>
        <small>
          {currentAgenda.current?.id === event.id
            ? 'Current'
            : currentAgenda.next?.id === event.id
              ? 'Next'
              : event.feed === 'work'
                ? 'Work calendar'
                : 'Family calendar'}
        </small>
      </span>
    </button>
  );
  const weatherLine = (
    <>
      {forecast && (
        <>
          High {forecast.high ?? '—'}° · Low {forecast.low ?? '—'}°{' '}
        </>
      )}
      <span className="cb-weather-icon" aria-label={currentWeather?.condition ?? 'Weather unavailable'}>
        {weatherSymbol(currentWeather?.condition ?? forecast?.condition)}
      </span>
    </>
  );
  function deviceButton(device: MapDevice) {
    const on = ['on', 'playing', 'open'].includes(device.state),
      writable =
        ['light', 'switch', 'media'].includes(device.kind) &&
        !['unavailable', 'unknown'].includes(device.state);
    return (
      <button
        key={device.entity_id}
        className="cb-device"
        disabled={busy || !writable}
        aria-pressed={on}
        onClick={() =>
          void act(
            async () => {
              const result =
                device.kind === 'media'
                  ? await api.panelMapMedia(device.entity_id, on ? 'pause' : 'play')
                  : await api.panelMapToggle(device.entity_id);
              if (!result.ok) throw new Error(result.message);
            },
            'Device updated',
            true,
          )
        }
      >
        <span>
          <strong>{device.display_name}</strong>
          <small>{device.state.replaceAll('_', ' ')}</small>
        </span>
        <span className="cb-switch" aria-hidden="true">
          {device.kind === 'media' ? (on ? 'Ⅱ' : '▶') : on ? 'On' : 'Off'}
        </span>
      </button>
    );
  }
  function displaySettings() {
    return (
      <>
        <div className="cb-palette-options">
          {PALETTES.map(([key, name]) => (
            <button
              key={key}
              className="cb-palette-option"
              aria-pressed={prefs.palette === key}
              onClick={() => changePrefs('palette', key)}
            >
              <span className={'cb-swatch ' + key} />
              {name}
            </button>
          ))}
        </div>
        {[
          [
            'appearance',
            'Appearance',
            [
              ['auto', 'Auto · device clock'],
              ['light', 'Day · light'],
              ['dark', 'Night · dark'],
            ],
          ],
          [
            'idle',
            'Return to photos after',
            [
              [0, 'Never'],
              [5, '5 seconds · test'],
              [60, '1 minute'],
              [120, '2 minutes'],
              [300, '5 minutes'],
              [600, '10 minutes'],
            ],
          ],
          ['slide', 'Change photo every', SLIDE_INTERVALS.map(([seconds, label]) => [seconds, label])],
          [
            'taskEvery',
            'Show tasks between photos',
            [
              [0, 'Never'],
              [3, 'Every 3 photos'],
              [5, 'Every 5 photos'],
              [10, 'Every 10 photos'],
              [20, 'Every 20 photos'],
            ],
          ],
          [
            'taskSeconds',
            'Keep task reminder on screen',
            [
              [8, '8 seconds'],
              [12, '12 seconds'],
              [20, '20 seconds'],
              [30, '30 seconds'],
            ],
          ],
        ].map(([key, label, options]) => (
          <label className="cb-setting" key={String(key)}>
            <strong>{String(label)}</strong>
            <select
              aria-label={String(label)}
              value={prefs[key as keyof DisplayPrefs]}
              onChange={(e) =>
                changePrefs(
                  key as keyof DisplayPrefs,
                  key === 'appearance' ? e.currentTarget.value : Number(e.currentTarget.value),
                )
              }
            >
              {(options as (string | number)[][]).map(([value, label]) => (
                <option key={String(value)} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        ))}
        <p className="cb-muted">Saved for this display. Auto is light from 7 AM to 7 PM.</p>
      </>
    );
  }

  const theme =
    prefs.appearance === 'auto'
      ? now.getHours() >= 7 && now.getHours() < 19
        ? 'light'
        : 'dark'
      : prefs.appearance;
  return (
    <div
      className={'cribbiler' + (keyboard ? ' has-keyboard' : '')}
      data-theme={theme}
      data-palette={prefs.palette}
      data-page={page}
      onFocusCapture={(e) => {
        const el = e.target;
        if (
          (el instanceof HTMLInputElement &&
            !['file', 'checkbox', 'range', 'color', 'button'].includes(el.type)) ||
          el instanceof HTMLTextAreaElement
        ) {
          setKeyboard(el);
          window.setTimeout(() => el.scrollIntoView({ block: 'nearest' }), 0);
        }
      }}
      onPointerDownCapture={() => {
        activity.current = Date.now();
      }}
      onKeyDownCapture={() => {
        activity.current = Date.now();
      }}
    >
      <main className="cb-stage" style={{ transform: `scale(${scale})` }} aria-label="Cribbiler home hub">
        <header>
          <div className="cb-brand">
            <div className="cb-brand-mark">c</div>
            <div>
              <h1>cribbiler</h1>
              <p>Your home, together.</p>
            </div>
          </div>
          <button className="cb-with-icon cb-quiet" onClick={openFrame}>
            <Icon name="photo" />
            Photo frame
          </button>
          <button className="cb-with-icon cb-primary" onClick={() => setModal('voice')}>
            <Icon name="mic" />
            Talk to home
          </button>
          <div className="cb-divider" />
          <div className="cb-clock">
            <strong>{hour(now, zone)}</strong>
            <p>
              {now.toLocaleDateString('en-US', {
                timeZone: zone,
                weekday: 'short',
                month: 'short',
                day: 'numeric',
              })}
            </p>
          </div>
          <button aria-label="Quick display settings" onClick={() => setModal('display')}>
            <Icon name="settings" />
          </button>
        </header>
        <div
          className="cb-page"
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest('button,input,textarea,select,[data-scroll]')) return;
            swipe.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerUp={(e) => {
            const start = swipe.current;
            swipe.current = null;
            if (!start || Math.abs(e.clientY - start.y) > 60 || Math.abs(e.clientX - start.x) < 120) return;
            const index = nav.findIndex((n) => n[0] === page);
            if (index >= 0) go(nav[(index + (e.clientX < start.x ? 1 : 4)) % 5][0]);
          }}
        >
          {offline && (
            <div className="cb-offline" role="alert">
              Connection interrupted. Showing the last saved view.{' '}
              <button onClick={() => void refresh()}>Retry</button>
            </div>
          )}
          {page === 'home' && (
            <div className="cb-home-grid">
              <div className="cb-card cb-photo-card">
                {photo ? (
                  <img
                    className="cb-photo-fill"
                    src={pensieveSrc(photo.src)!}
                    alt={photo.people.join(', ') || 'Household photo'}
                  />
                ) : (
                  <div className="cb-photo-empty">
                    <Icon name="photo" />
                    <h2>A place for your memories.</h2>
                    <p>Connect your photo library to bring them home.</p>
                  </div>
                )}
                <div className="cb-photo-shade" />
                <div className="cb-photo-top">
                  <Icon name="photo" />
                  <span>
                    {panel?.blocks.pensieve?.status === 'not_connected'
                      ? 'Your family photos'
                      : 'Family moments · on this day'}
                  </span>
                </div>
                <div className="cb-photo-bottom">
                  <div>
                    <h2>{photo ? photo.ago : 'Made for your everyday.'}</h2>
                    <p>
                      {photo
                        ? [photo.people.join(', '), photo.place].filter(Boolean).join(' · ')
                        : 'Your plans, people and little things, together.'}
                    </p>
                  </div>
                  <button onClick={openFrame}>View photos</button>
                </div>
              </div>
              <div className="cb-home-side">
                <article className="cb-card">
                  <div className="cb-card-header">
                    <h2>Today, at a glance</h2>
                    <button
                      className="cb-link"
                      onClick={() => {
                        setSelected(today);
                        go('calendar');
                      }}
                    >
                      Your day →
                    </button>
                  </div>
                  <div className="cb-overview-content" data-scroll>
                    {dayEvents(today)
                      .slice(0, 4)
                      .map((event) => (
                        <button
                          key={event.id}
                          className={'cb-agenda' + eventClass(event)}
                          onClick={() => {
                            setSelected(today);
                            setView('day');
                            go('calendar');
                          }}
                        >
                          <time>{eventLabel(event)}</time>
                          <span className="cb-agenda-info">
                            <strong>{event.title}</strong>
                            <small>
                              {currentAgenda.current?.id === event.id
                                ? 'Current'
                                : currentAgenda.next?.id === event.id
                                  ? 'Next'
                                  : event.all_day
                                    ? 'All day'
                                    : event.end_label
                                      ? 'Until ' + event.end_label
                                      : 'Family calendar'}
                            </small>
                          </span>
                        </button>
                      ))}
                    {!dayEvents(today).length && (
                      <p className="cb-empty">
                        A clear day ahead.
                        <br />
                        Your events will appear here.
                      </p>
                    )}
                  </div>
                </article>
                <div className="cb-quick-row">
                  <button className="cb-card cb-quick" onClick={() => go('lists')}>
                    <div className="cb-row">
                      <Icon name="list" />
                      <span className="cb-count-pill">{pending.length} to do</span>
                    </div>
                    <div>
                      <strong>Tasks & shopping</strong>
                      <span>One place for the little things</span>
                    </div>
                  </button>
                  <button className="cb-card cb-quick cb-note" onClick={() => go('messages')}>
                    <Icon name="note" />
                    <div>
                      <strong>Family messages</strong>
                      <span>Leave a note, your way</span>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}
          {page === 'calendar' && (
            <div className="cb-calendar-layout">
              <div className="cb-page-title">
                <div>
                  <h2>Your calendar</h2>
                  <p>Plans for the day, room for the month.</p>
                </div>
                <button className="cb-primary" onClick={() => openEvent()}>
                  + Add event
                </button>
              </div>
              <div className="cb-calendar-toolbar">
                <div className="cb-calendar-actions">
                  <button
                    aria-label="Previous calendar period"
                    onClick={() =>
                      setSelected(
                        view === 'month'
                          ? new Date(
                              Date.UTC(Number(selected.slice(0, 4)), Number(selected.slice(5, 7)) - 2, 1),
                            )
                              .toISOString()
                              .slice(0, 10)
                          : shiftDay(selected, view === 'week' ? -7 : -1),
                      )
                    }
                  >
                    ←
                  </button>
                  <button onClick={() => setSelected(today)}>Today</button>
                  <button
                    aria-label="Next calendar period"
                    onClick={() =>
                      setSelected(
                        view === 'month'
                          ? new Date(Date.UTC(Number(selected.slice(0, 4)), Number(selected.slice(5, 7)), 1))
                              .toISOString()
                              .slice(0, 10)
                          : shiftDay(selected, view === 'week' ? 7 : 1),
                      )
                    }
                  >
                    →
                  </button>
                </div>
                <strong>
                  {new Date(selected + 'T12:00:00Z').toLocaleDateString('en-US', {
                    timeZone: 'UTC',
                    month: 'long',
                    ...(view === 'day' ? { day: 'numeric' } : {}),
                    year: 'numeric',
                  })}
                </strong>
                <div className="cb-segmented" role="group" aria-label="Calendar view">
                  {(['day', 'week', 'month'] as const).map((v) => (
                    <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>
                      {v[0].toUpperCase() + v.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
              {view === 'month' ? (
                <MonthCalendar
                  selected={selected}
                  today={today}
                  eventsFor={dayEvents}
                  labelFor={eventLabel}
                  classFor={eventClass}
                  onDay={(day) => {
                    setSelected(day);
                    setView('day');
                  }}
                />
              ) : (
                <div className={'cb-calendar cb-' + view} data-scroll>
                  {calendarDays(selected, view).map((day) => (
                    <article
                      key={day}
                      className={'cb-card cb-calendar-day' + (day === today ? ' cb-today' : '')}
                    >
                      <button
                        className="cb-calendar-date"
                        aria-label={'Open ' + day}
                        onClick={() => {
                          setSelected(day);
                          setView('day');
                        }}
                      >
                        {new Date(day + 'T12:00:00Z').toLocaleDateString('en-US', {
                          timeZone: 'UTC',
                          weekday: 'short',
                          day: 'numeric',
                        })}
                      </button>
                      {dayEvents(day).map((event) =>
                        view === 'day' ? (
                          eventRow(event)
                        ) : (
                          <button
                            key={event.id}
                            className={'cb-calendar-entry' + eventClass(event)}
                            onClick={() => openEvent(event)}
                          >
                            <small>{eventLabel(event)}</small>
                            <strong>{event.title}</strong>
                          </button>
                        ),
                      )}
                      {!dayEvents(day).length && view === 'day' && (
                        <p className="cb-empty">Nothing planned. Leave some room for the good things.</p>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
          {page === 'lists' && (
            <>
              <div className="cb-page-title">
                <div>
                  <h2>Little things, together</h2>
                  <p>Your people. Your stores. Your way.</p>
                </div>
                <span className="cb-badge">Saved in your home</span>
              </div>
              <div className="cb-split">
                <article className="cb-card cb-list-column">
                  <div className="cb-card-header">
                    <h2>Today's tasks</h2>
                    <button onClick={() => openTask()}>+ Add task</button>
                  </div>
                  <div className="cb-rows" data-scroll>
                    {tasks.map(({ person, item }) => (
                      <div
                        key={`${person.id}:${item.id}:${item.part}`}
                        className={'cb-item' + (item.done ? ' cb-done' : '')}
                      >
                        <button
                          className="cb-check"
                          disabled={busy}
                          aria-label={(item.done ? 'Undo ' : 'Complete ') + item.name + ' for ' + person.name}
                          aria-pressed={item.done}
                          onClick={() => toggleTask(person.id, item)}
                        >
                          {item.done ? <Icon name="check" /> : null}
                        </button>
                        {avatar(person.id, person.name)}
                        <button className="cb-item-title" onClick={() => openTask(person.id, item)}>
                          <strong>{item.name}</strong>
                          <small>
                            {person.name}
                            {item.part === 'anytime' ? '' : ' · ' + item.part}
                          </small>
                        </button>
                      </div>
                    ))}
                    {!tasks.length && (
                      <p className="cb-empty">
                        A little less to do.
                        <br />A parent can add household tasks.
                      </p>
                    )}
                  </div>
                  <div className="cb-panel-foot">Each person uses their PIN to check off tasks.</div>
                </article>
                <article className="cb-card cb-list-column">
                  <div className="cb-card-header">
                    <h2>Shopping</h2>
                    <button
                      className="cb-primary"
                      onClick={() => {
                        setShopDraft({ id: '', name: '' });
                        setModal('shopping');
                      }}
                    >
                      + Add item
                    </button>
                  </div>
                  <div className="cb-list-selector">
                    <label htmlFor="cb-store">List</label>
                    <select id="cb-store" value={listId} onChange={(e) => setListId(e.currentTarget.value)}>
                      {data.lists.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => {
                        setStoreName(data.lists.find((l) => l.id === listId)?.name ?? '');
                        setModal('stores');
                      }}
                    >
                      Manage
                    </button>
                  </div>
                  <div className="cb-rows" data-scroll>
                    {data.items
                      .filter((i) => i.list_id === listId)
                      .map((item) => (
                        <div key={item.id} className={'cb-item' + (item.done ? ' cb-done' : '')}>
                          <button
                            className="cb-check"
                            disabled={busy}
                            aria-label={(item.done ? 'Undo ' : 'Check off ') + item.name}
                            aria-pressed={item.done}
                            onClick={() =>
                              void act(
                                () => changeHousehold('/items/' + item.id, 'PATCH', { done: !item.done }),
                                'List updated',
                                true,
                              )
                            }
                          >
                            {item.done ? <Icon name="check" /> : null}
                          </button>
                          <button
                            className="cb-item-title"
                            onClick={() => {
                              setShopDraft({ id: item.id, name: item.name });
                              setModal('shopping');
                            }}
                          >
                            <strong>{item.name}</strong>
                          </button>
                        </div>
                      ))}
                    {!data.items.some((i) => i.list_id === listId) && (
                      <p className="cb-empty">
                        Your list is clear.
                        <br />
                        Add something when you need it.
                      </p>
                    )}
                  </div>
                  <div className="cb-panel-foot">Separate lists for each store. Changes are saved.</div>
                </article>
              </div>
            </>
          )}
          {page === 'messages' && (
            <>
              <div className="cb-page-title">
                <div>
                  <h2>A note for everyone</h2>
                  <p>Type it, or write it with your finger.</p>
                </div>
                <div className="cb-view-actions">
                  <button
                    className="cb-with-icon"
                    onClick={() => {
                      setNoteText('');
                      setStrokes([]);
                      setDraw(true);
                      setModal('message');
                    }}
                  >
                    <Icon name="note" />
                    Handwrite
                  </button>
                  <button
                    className="cb-primary"
                    onClick={() => {
                      setNoteText('');
                      setStrokes([]);
                      setDraw(false);
                      setModal('message');
                    }}
                  >
                    + Type a note
                  </button>
                </div>
              </div>
              <div className="cb-message-grid" data-scroll>
                {data.messages.map((message) => (
                  <article className="cb-card cb-message-card" key={message.id}>
                    <p className="cb-message-text">{message.text}</p>
                    {message.strokes.length > 0 && <InkPicture strokes={message.strokes} />}
                    <div className="cb-row">
                      <time>
                        {new Date(message.created_at).toLocaleDateString('en-US', {
                          timeZone: zone,
                          month: 'short',
                          day: 'numeric',
                        })}
                      </time>
                      <button
                        onClick={() =>
                          confirm(
                            'Remove this message?',
                            'This removes the saved message from the household board.',
                            () => changeHousehold('/messages/' + message.id, 'DELETE'),
                          )
                        }
                      >
                        Remove
                      </button>
                    </div>
                  </article>
                ))}
                {!data.messages.length && (
                  <article className="cb-card cb-message-card">
                    <h3>A little hello goes a long way.</h3>
                    <p>Leave the first note for your household.</p>
                  </article>
                )}
              </div>
            </>
          )}
          {page === 'house' && (
            <>
              <div className="cb-page-title">
                <div>
                  <h2>Make yourself at home</h2>
                  <p>Quick room controls. Expand a room, or browse by type.</p>
                </div>
                <button
                  onClick={() => {
                    setRoom('all');
                    setKind('all');
                    setModal('devices');
                  }}
                >
                  All devices
                </button>
              </div>
              <div className="cb-house-grid">
                <article className="cb-card cb-house-main">
                  <div className="cb-card-header">
                    <h2>Rooms · quick controls</h2>
                    <div className="cb-calendar-actions">
                      <button
                        aria-label="Previous rooms"
                        onClick={() => roomsRef.current?.scrollBy({ left: -660, behavior: 'smooth' })}
                      >
                        ←
                      </button>
                      <button
                        aria-label="Next rooms"
                        onClick={() => roomsRef.current?.scrollBy({ left: 660, behavior: 'smooth' })}
                      >
                        →
                      </button>
                    </div>
                  </div>
                  <div className="cb-house-strip" ref={roomsRef} data-scroll>
                    {rooms
                      .filter((r) => devices.some((d) => d.room === r.id))
                      .map((r) => {
                        const all = devices.filter((d) => d.room === r.id),
                          chosen =
                            data.quick[r.id] ??
                            all
                              .filter((d) => ['light', 'switch', 'media'].includes(d.kind))
                              .slice(0, 2)
                              .map((d) => d.entity_id);
                        return (
                          <article className="cb-room" key={r.id}>
                            <h3>{r.label}</h3>
                            <p className="cb-muted">{all.length} devices</p>
                            {chosen
                              .map((id) => all.find((d) => d.entity_id === id))
                              .filter((d): d is MapDevice => !!d)
                              .map(deviceButton)}
                            <button
                              className="cb-room-expand"
                              onClick={() => {
                                setRoom(r.id);
                                setKind('all');
                                setModal('devices');
                              }}
                            >
                              View all devices →
                            </button>
                            <button
                              className="cb-link"
                              onClick={() =>
                                requireParent(() => {
                                  go('settings');
                                  setSection('household');
                                })
                              }
                            >
                              Choose quick controls
                            </button>
                          </article>
                        );
                      })}
                    {!devices.length && (
                      <p className="cb-empty">
                        Your rooms will appear after Home Assistant is connected and devices are mapped.
                      </p>
                    )}
                  </div>
                  <div className="cb-panel-foot">Swipe sideways or expand a room.</div>
                </article>
                <aside className="cb-card cb-compact-weather" data-scroll>
                  <h3>Outside</h3>
                  <span className="cb-weather-icon">{weatherSymbol(currentWeather?.condition)}</span>
                  <strong>
                    {currentWeather?.temperature ?? '—'}
                    {currentWeather?.unit ?? '°'}
                  </strong>
                  <p>{currentWeather?.condition?.replaceAll('-', ' ') ?? 'Weather not connected'}</p>
                  <p>{weatherLine}</p>
                  {currentWeather?.stale && <span className="cb-badge">Last known weather</span>}
                  <hr />
                  <h3>Browse devices</h3>
                  {['lights', 'fans', 'climate', 'media', 'all'].map((type) => (
                    <button
                      key={type}
                      onClick={() => {
                        setRoom('all');
                        setKind(type);
                        setModal('devices');
                      }}
                    >
                      {type === 'all' ? 'All devices' : type[0].toUpperCase() + type.slice(1)}
                    </button>
                  ))}
                </aside>
              </div>
            </>
          )}
          {page === 'settings' && (
            <div className="cb-settings" data-scroll>
              <div className="cb-page-title">
                <div>
                  <h2>Parent settings</h2>
                  <p>Connections, household and display.</p>
                </div>
                <div className="cb-view-actions">
                  {parent && (
                    <button
                      onClick={() => {
                        wallTokens.current = {};
                        void api
                          .signOut()
                          .then(onSessionChange)
                          .catch((error) => setProblem(error.message));
                      }}
                    >
                      Lock parent settings
                    </button>
                  )}
                  <button onClick={() => go('home')}>Back to home</button>
                </div>
              </div>
              {!parent ? (
                <article className="cb-card cb-parent-box">
                  <h3>For the grown-ups</h3>
                  <p>Sign in with an existing parent account to manage household settings.</p>
                  <button className="cb-primary" onClick={() => setModal('login')}>
                    Parent sign-in
                  </button>
                </article>
              ) : (
                <>
                  <div className="cb-parent-tabs">
                    {['connections', 'household', 'display'].map((s) => (
                      <button
                        key={s}
                        aria-current={section === s ? 'page' : undefined}
                        onClick={() => setSection(s)}
                      >
                        {s[0].toUpperCase() + s.slice(1)}
                      </button>
                    ))}
                  </div>
                  {section === 'display' && (
                    <article className="cb-card cb-parent-box">{displaySettings()}</article>
                  )}
                  {section === 'connections' && (
                    <div className="cb-connection-grid">
                      {[
                        ['Family photos', 'Your existing Immich library.'],
                        ['Home Assistant', 'Room devices, media and weather.'],
                        ['Calendar', 'Local events work now. Connect external calendars during setup.'],
                        ['Voice', 'Reuse your existing Home Assistant voice pipeline.'],
                      ].map(([name, detail]) => (
                        <article className="cb-card cb-connection-card" key={name}>
                          <h3>{name}</h3>
                          <p>{detail}</p>
                          <span className="cb-badge">
                            {name === 'Family photos'
                              ? (panel?.blocks.pensieve?.status ?? 'Not set up')
                              : name === 'Home Assistant'
                                ? devices.length
                                  ? 'Mapped devices available'
                                  : 'Not set up'
                                : name === 'Calendar'
                                  ? 'Local calendar available'
                                  : 'Not paired'}
                          </span>
                        </article>
                      ))}
                    </div>
                  )}
                  {section === 'household' && (
                    <>
                      <article className="cb-card cb-parent-box">
                        <h3>Your people</h3>
                        <p>
                          Pictures represent who a task belongs to. A bold initial appears when no picture is
                          selected.
                        </p>
                        {people.map((person, index) => (
                          <div className="cb-household-row" key={person.id}>
                            {avatar(person.id, person.name)}
                            <strong>{person.name}</strong>
                            <div className="cb-calendar-actions">
                              <button
                                disabled={index === 0 || busy}
                                aria-label={'Move ' + person.name + ' earlier'}
                                onClick={() =>
                                  void act(
                                    () => {
                                      const ordered = people.map((p, i) => ({
                                        ...data.profiles.find((q) => q.user_id === p.id),
                                        user_id: p.id,
                                        initial: data.profiles.find((q) => q.user_id === p.id)?.initial ?? '',
                                        photo: data.profiles.find((q) => q.user_id === p.id)?.photo ?? null,
                                        sort: i,
                                      }));
                                      [ordered[index - 1].sort, ordered[index].sort] = [index, index - 1];
                                      return saveHousehold({ profiles: ordered, quick: data.quick });
                                    },
                                    'Order saved',
                                    true,
                                  )
                                }
                              >
                                ↑
                              </button>
                              <button
                                onClick={() => {
                                  setNewPin('');
                                  setProfileDraft(
                                    data.profiles.find((p) => p.user_id === person.id) ?? {
                                      user_id: person.id,
                                      initial: '',
                                      photo: null,
                                      sort: index,
                                    },
                                  );
                                  setModal('person');
                                }}
                              >
                                Edit picture / initial
                              </button>
                            </div>
                          </div>
                        ))}
                      </article>
                      <article className="cb-card cb-parent-box">
                        <h3>Room quick controls</h3>
                        <p>
                          Choose up to two devices per room. All mapped devices remain available through View
                          all devices.
                        </p>
                        {rooms
                          .filter((r) => devices.some((d) => d.room === r.id))
                          .map((r) => (
                            <div key={r.id}>
                              <h4>{r.label}</h4>
                              <div className="cb-quick-options">
                                {devices
                                  .filter(
                                    (d) => d.room === r.id && ['light', 'switch', 'media'].includes(d.kind),
                                  )
                                  .map((d) => (
                                    <button
                                      key={d.entity_id}
                                      aria-pressed={(data.quick[r.id] ?? []).includes(d.entity_id)}
                                      disabled={busy}
                                      onClick={() => {
                                        const current = data.quick[r.id] ?? [],
                                          next = current.includes(d.entity_id)
                                            ? current.filter((id) => id !== d.entity_id)
                                            : [...current, d.entity_id];
                                        if (next.length > 2) {
                                          announce('Choose up to two quick controls per room.');
                                          return;
                                        }
                                        void act(
                                          () =>
                                            saveHousehold({
                                              profiles: data.profiles,
                                              quick: { ...data.quick, [r.id]: next },
                                            }),
                                          'Quick controls saved',
                                          true,
                                        );
                                      }}
                                    >
                                      {d.display_name}
                                    </button>
                                  ))}
                              </div>
                            </div>
                          ))}
                      </article>
                    </>
                  )}
                </>
              )}
            </div>
          )}
        </div>
        <nav aria-label="Main pages">
          {nav.map(([id, label, icon]) => (
            <button key={id} aria-current={page === id ? 'page' : undefined} onClick={() => go(id)}>
              <Icon name={icon} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
        {toast && (
          <div className="cb-toast" role="status" aria-live="polite">
            {toast}
          </div>
        )}
        {problem && !modal && (
          <div className="cb-problem" role="alert">
            {problem}
            <button onClick={() => setProblem('')}>Dismiss</button>
          </div>
        )}
        {frame && (
          <>
            <button
              className="cb-frame"
              aria-label="Photo frame. Touch the photo to open home."
              onClick={closeFrame}
            >
              {photo && <img className="cb-frame-photo" src={pensieveSrc(photo.src)!} alt="" />}
              <span className="cb-frame-overlay" />
              <span className="cb-night-dim" />
              <span className="cb-frame-tag">CRIBBILER · {photo ? 'FAMILY MOMENTS' : 'YOUR HOME'}</span>
              <span className="cb-frame-info">
                <time>{hour(now, zone)}</time>
                <span>
                  {now.toLocaleDateString('en-US', {
                    timeZone: zone,
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                  })}
                </span>
                <span className="cb-frame-weather">{weatherLine}</span>
                {currentAgenda.current && (
                  <span className="cb-frame-agenda">
                    <strong>Current</strong> — {currentAgenda.current.title}
                  </span>
                )}
                {currentAgenda.next && (
                  <span className="cb-frame-agenda">
                    <strong>Next</strong> — {currentAgenda.next.title}
                  </span>
                )}
              </span>
              {rotation.reminder && (
                <span className="cb-frame-tasks">
                  <h2>A little reminder</h2>
                  {pending.slice(0, 5).map(({ person, item }) => (
                    <span className="cb-frame-task" key={person.id + item.id}>
                      {avatar(person.id, person.name)}
                      <span>
                        <strong>{item.name}</strong>
                        <small>{person.name}</small>
                      </span>
                    </span>
                  ))}
                </span>
              )}
            </button>
            {photo && !rotation.reminder && (
              <button
                className="cb-frame-hold"
                onClick={togglePhotoHold}
                aria-pressed={heldPhoto !== null}
                aria-label={heldPhoto ? 'Continue photo slideshow' : 'Hold this photo'}
              >
                <Icon name={heldPhoto ? 'play' : 'pause'} />
                {heldPhoto ? 'Continue' : 'Hold this photo'}
              </button>
            )}
          </>
        )}
        {/* Editors share one keyboard and the same server API as every other client. */}
        {modal && (
          <Sheet
            title={
              modal === 'confirm'
                ? confirmation.title
                : (
                    {
                      display: 'Quick display settings',
                      message: draw ? 'Handwrite a message' : 'Type a message',
                      event: eventDraft.id ? 'Edit event' : 'Add event',
                      task: taskDraft.id ? 'Edit task' : 'Add task',
                      shopping: shopDraft.id ? 'Edit shopping item' : 'Add shopping item',
                      stores: 'Your shopping lists',
                      person: 'Household picture and initial',
                      pin: 'Open with your PIN',
                      login: 'Parent sign-in',
                      devices:
                        room === 'all'
                          ? 'All rooms'
                          : (rooms.find((r) => r.id === room)?.label ?? 'Room devices'),
                      voice: 'Talk to your home',
                    } as Record<string, string>
                  )[modal]
            }
            onClose={close}
          >
            {problem && (
              <p className="cb-form-error" role="alert">
                {problem}
              </p>
            )}
            {modal === 'display' && (
              <>
                <div className="cb-setting">
                  <div>
                    <strong>Parent settings</strong>
                    <p>Connections, household and display.</p>
                  </div>
                  <button className="cb-primary" onClick={() => go('settings')}>
                    Parent settings
                  </button>
                </div>
                {displaySettings()}
              </>
            )}
            {modal === 'message' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void act(
                    () => changeHousehold('/messages', 'POST', { text: noteText, strokes }),
                    'Message posted',
                  );
                }}
              >
                {draw ? (
                  <Drawing strokes={strokes} onChange={setStrokes} />
                ) : (
                  <label className="cb-field">
                    <span>Message</span>
                    <textarea
                      aria-label="Message text"
                      inputMode="none"
                      maxLength={1000}
                      value={noteText}
                      placeholder="What would you like everyone to know?"
                      onInput={(e) => setNoteText(e.currentTarget.value)}
                    />
                  </label>
                )}
                <p className="cb-muted">Saved to your household board.</p>
                <div className="cb-dialog-actions">
                  <button type="button" onClick={close}>
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="cb-primary"
                    disabled={busy || (!noteText.trim() && !strokes.length)}
                  >
                    Post message
                  </button>
                </div>
              </form>
            )}
            {modal === 'shopping' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void act(
                    () =>
                      changeHousehold(
                        shopDraft.id ? '/items/' + shopDraft.id : '/items',
                        shopDraft.id ? 'PATCH' : 'POST',
                        { name: shopDraft.name, list_id: listId },
                      ),
                    'Shopping list saved',
                  );
                }}
              >
                <Field
                  label="Item name"
                  value={shopDraft.name}
                  maxLength={100}
                  required
                  onValue={(name) => setShopDraft({ ...shopDraft, name })}
                />
                <div className="cb-dialog-actions">
                  {shopDraft.id && (
                    <button
                      type="button"
                      onClick={() =>
                        listId === 'household'
                          ? void act(
                              () => changeHousehold('/items/' + shopDraft.id, 'PATCH', { done: true }),
                              'Item checked off',
                            )
                          : confirm('Remove this item?', shopDraft.name, () =>
                              changeHousehold('/items/' + shopDraft.id, 'DELETE'),
                            )
                      }
                    >
                      {listId === 'household' ? 'Check off item' : 'Remove'}
                    </button>
                  )}
                  <button type="button" onClick={close}>
                    Cancel
                  </button>
                  <button className="cb-primary" type="submit" disabled={busy}>
                    Save item
                  </button>
                </div>
              </form>
            )}
            {modal === 'stores' && (
              <>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void act(
                      () => changeHousehold('/lists', 'POST', { name: storeName }),
                      'New list created',
                    );
                  }}
                >
                  <Field label="List name" value={storeName} maxLength={45} required onValue={setStoreName} />
                  <div className="cb-dialog-actions">
                    {listId !== 'household' && (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void act(
                              () => changeHousehold('/lists/' + listId, 'PATCH', { name: storeName }),
                              'List renamed',
                            )
                          }
                        >
                          Rename selected
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            confirm(
                              'Delete this list?',
                              'Its saved shopping items will also be removed.',
                              async () => {
                                await changeHousehold('/lists/' + listId, 'DELETE');
                                setListId('household');
                              },
                            )
                          }
                        >
                          Delete selected
                        </button>
                      </>
                    )}
                    <button className="cb-primary" type="submit" disabled={busy}>
                      + Create new list
                    </button>
                  </div>
                </form>
                <p className="cb-muted">
                  The shared Groceries list is kept for existing household and voice integrations.
                </p>
              </>
            )}
            {modal === 'event' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void commitEvent().catch((error) =>
                    setProblem(error instanceof Error ? error.message : 'Could not save the event.'),
                  );
                }}
              >
                <div className="cb-edit-form">
                  <div className="cb-wide">
                    <Field
                      label="Event title"
                      value={eventDraft.title}
                      required
                      maxLength={120}
                      onValue={(title) => setEventDraft({ ...eventDraft, title })}
                    />
                  </div>
                  <Field
                    label="Date · YYYY-MM-DD"
                    value={eventDraft.day}
                    required
                    maxLength={10}
                    pattern="[0-9]{4}-[0-9]{2}-[0-9]{2}"
                    onValue={(day) => setEventDraft({ ...eventDraft, day })}
                  />
                  <label className="cb-field">
                    <span>All day</span>
                    <select
                      value={String(eventDraft.allDay)}
                      onChange={(e) =>
                        setEventDraft({ ...eventDraft, allDay: e.currentTarget.value === 'true' })
                      }
                    >
                      <option value="false">Timed event</option>
                      <option value="true">All day</option>
                    </select>
                  </label>
                  {!eventDraft.allDay && (
                    <>
                      <Field
                        label="Time · HH:MM"
                        value={eventDraft.start}
                        required
                        maxLength={5}
                        pattern="[0-9]{2}:[0-9]{2}"
                        onValue={(start) => setEventDraft({ ...eventDraft, start })}
                      />
                      <label className="cb-field">
                        <span>Duration</span>
                        <select
                          value={eventDraft.duration}
                          onChange={(e) => setEventDraft({ ...eventDraft, duration: e.currentTarget.value })}
                        >
                          {[15, 30, 60, 90, 120, 180, 240, 480].map((n) => (
                            <option key={n} value={n}>
                              {n < 60 ? n + ' minutes' : n / 60 + ' hours'}
                            </option>
                          ))}
                        </select>
                      </label>
                    </>
                  )}
                </div>
                <p className="cb-muted">
                  House timezone: {zone}. Existing calendar permissions and PINs apply.
                  {eventDraft.id && !/^family:b0[0-9a-f]{32}$/.test(eventDraft.id)
                    ? ' Imported events may be read-only.'
                    : ''}
                </p>
                <div className="cb-dialog-actions">
                  {eventDraft.id && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void commitEvent(true).catch((error) =>
                          setProblem(error instanceof Error ? error.message : 'Could not remove the event.'),
                        )
                      }
                    >
                      Remove event
                    </button>
                  )}
                  <button type="button" onClick={close}>
                    Cancel
                  </button>
                  <button className="cb-primary" disabled={busy} type="submit">
                    Continue with PIN
                  </button>
                </div>
              </form>
            )}
            {modal === 'pin' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const continuation = afterPin.current;
                  void act(async () => {
                    const opened = await api.openTasksWall(pinPerson, pin);
                    if (opened.state !== 'open')
                      throw new Error(
                        opened.state === 'wait'
                          ? `Please wait ${opened.wait_seconds} seconds before trying again.`
                          : 'That PIN did not match.',
                      );
                    wallTokens.current[pinPerson] = {
                      token: opened.wall_session,
                      until: Date.now() + 50_000,
                    };
                    setPin('');
                    if (continuation) await continuation(opened.wall_session);
                  }, 'Saved');
                }}
              >
                <p className="cb-muted">
                  For {people.find((p) => p.id === pinPerson)?.name ?? 'your household'}. A parent PIN can
                  also open a family task list.
                </p>
                <Field
                  label="Four-digit PIN"
                  value={pin}
                  onValue={setPin}
                  maxLength={4}
                  type="password"
                  pattern="[0-9]{4}"
                  required
                />
                <p className="cb-muted">PINs are set by a parent in household account settings.</p>
                <div className="cb-dialog-actions">
                  <button type="button" onClick={close}>
                    Cancel
                  </button>
                  <button className="cb-primary" type="submit" disabled={busy}>
                    Open
                  </button>
                </div>
              </form>
            )}
            {modal === 'task' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void act(async () => {
                    if (!parent) throw new Error('Parent sign-in is required.');
                    const input: TaskInput = {
                      name: taskDraft.name,
                      who: [taskDraft.person],
                      parts: Number(taskDraft.part),
                      rule:
                        taskDraft.frequency === 'once' ? { freq: 'once' } : { freq: 'daily', interval: 1 },
                    };
                    if (taskDraft.id) {
                      await api.patchTask(taskDraft.id, { name: input.name });
                      if (taskDraft.person !== taskDraft.originalPerson)
                        await api.assignTask(taskDraft.id, { who: input.who, mode: 'each' });
                    } else await api.addTask(input);
                  }, 'Task saved');
                }}
              >
                <Field
                  label="Task title"
                  value={taskDraft.name}
                  maxLength={100}
                  required
                  onValue={(name) => setTaskDraft({ ...taskDraft, name })}
                />
                <label className="cb-field">
                  <span>Assigned to</span>
                  <select
                    required
                    value={taskDraft.person}
                    onChange={(e) => setTaskDraft({ ...taskDraft, person: e.currentTarget.value })}
                  >
                    {people.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
                {taskDraft.id && taskDraft.person !== taskDraft.originalPerson && (
                  <p className="cb-muted">
                    This assigns the task only to the selected person. Existing completion history is
                    retained.
                  </p>
                )}
                {!taskDraft.id && (
                  <div className="cb-edit-form">
                    <label className="cb-field">
                      <span>When</span>
                      <select
                        value={taskDraft.part}
                        onChange={(e) => setTaskDraft({ ...taskDraft, part: e.currentTarget.value })}
                      >
                        <option value="0">Any time</option>
                        <option value="1">Morning</option>
                        <option value="2">Afternoon</option>
                        <option value="4">Evening</option>
                      </select>
                    </label>
                    <label className="cb-field">
                      <span>Repeat</span>
                      <select
                        value={taskDraft.frequency}
                        onChange={(e) => setTaskDraft({ ...taskDraft, frequency: e.currentTarget.value })}
                      >
                        <option value="daily">Daily</option>
                        <option value="once">One time</option>
                      </select>
                    </label>
                  </div>
                )}
                <div className="cb-dialog-actions">
                  {taskDraft.id && (
                    <button
                      type="button"
                      onClick={() =>
                        confirm(
                          'Remove this task?',
                          'The task is archived; its completion history is retained.',
                          () => api.archiveTask(taskDraft.id),
                        )
                      }
                    >
                      Remove task
                    </button>
                  )}
                  <button type="button" onClick={close}>
                    Cancel
                  </button>
                  <button className="cb-primary" type="submit" disabled={busy}>
                    Save task
                  </button>
                </div>
              </form>
            )}
            {modal === 'login' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void act(async () => {
                    await api.signIn(username, password);
                    await onSessionChange();
                  }, 'Signed in');
                }}
              >
                <p className="cb-muted">
                  Use an existing parent account. Your session is protected by the same server permissions as
                  the original app.
                </p>
                <Field
                  label="Parent username"
                  value={username}
                  onValue={setUsername}
                  required
                  autoCapitalize="none"
                />
                <Field
                  label="Parent password"
                  value={password}
                  onValue={setPassword}
                  type="password"
                  required
                  autoComplete="current-password"
                />
                <div className="cb-dialog-actions">
                  <button type="button" onClick={close}>
                    Cancel
                  </button>
                  <button className="cb-primary" type="submit" disabled={busy}>
                    Sign in
                  </button>
                </div>
              </form>
            )}
            {modal === 'person' && parent && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void act(async () => {
                    await saveHousehold({
                      profiles: [
                        ...data.profiles.filter((p) => p.user_id !== profileDraft.user_id),
                        profileDraft,
                      ],
                      quick: data.quick,
                    });
                    if (newPin) {
                      await api.setTaskPin(profileDraft.user_id, newPin);
                      setNewPin('');
                    }
                  }, 'Household profile saved');
                }}
              >
                <div className="cb-person-preview">
                  {profileDraft.photo ? (
                    <img src={profileDraft.photo} alt="Selected household picture" />
                  ) : (
                    <strong>
                      {profileDraft.initial ||
                        people.find((p) => p.id === profileDraft.user_id)?.name[0] ||
                        '?'}
                    </strong>
                  )}
                </div>
                <Field
                  label="Display name · optional"
                  value={profileDraft.display_name ?? ''}
                  onValue={(display_name) => setProfileDraft({ ...profileDraft, display_name })}
                  maxLength={50}
                />
                <Field
                  label="New wall PIN · optional"
                  type="password"
                  value={newPin}
                  onValue={setNewPin}
                  maxLength={4}
                  pattern="[0-9]{4}"
                />
                <p className="cb-muted">
                  Leave PIN blank to keep the existing one. PINs are never included in household exports.
                </p>
                <Field
                  label="Initial override · optional"
                  value={profileDraft.initial}
                  onValue={(initial) => setProfileDraft({ ...profileDraft, initial })}
                  maxLength={2}
                />
                <label className="cb-field">
                  <span>Choose a picture</span>
                  <input
                    aria-label="Choose a household picture"
                    type="file"
                    accept="image/jpeg,image/png"
                    onChange={async (e) => {
                      const file = e.currentTarget.files?.[0];
                      if (!file) return;
                      try {
                        if (file.size > 15_000_000) throw new Error('Choose a picture under 15 MB.');
                        const image = await createImageBitmap(file);
                        const canvas = document.createElement('canvas');
                        canvas.width = 256;
                        canvas.height = 256;
                        const ctx = canvas.getContext('2d')!;
                        ctx.fillStyle = 'white';
                        ctx.fillRect(0, 0, 256, 256);
                        const side = Math.min(image.width, image.height);
                        ctx.drawImage(
                          image,
                          (image.width - side) / 2,
                          (image.height - side) / 2,
                          side,
                          side,
                          0,
                          0,
                          256,
                          256,
                        );
                        image.close();
                        const photo = canvas.toDataURL('image/jpeg', 0.8);
                        if (photo.length > 90000)
                          throw new Error('This picture is too complex; choose a smaller image.');
                        setProfileDraft({ ...profileDraft, photo });
                      } catch (error) {
                        setProblem(
                          error instanceof Error ? error.message : 'That picture could not be opened.',
                        );
                      }
                    }}
                  />
                </label>
                <div className="cb-dialog-actions">
                  <button type="button" onClick={() => setProfileDraft({ ...profileDraft, photo: null })}>
                    Use initial instead
                  </button>
                  <button className="cb-primary" type="submit" disabled={busy}>
                    Save picture
                  </button>
                </div>
              </form>
            )}
            {modal === 'devices' && (
              <>
                <div className="cb-device-filters">
                  <select
                    aria-label="Filter devices by room"
                    value={room}
                    onChange={(e) => setRoom(e.currentTarget.value)}
                  >
                    <option value="all">All rooms</option>
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter devices by type"
                    value={kind}
                    onChange={(e) => setKind(e.currentTarget.value)}
                  >
                    {['all', 'lights', 'fans', 'climate', 'media', 'other'].map((k) => (
                      <option key={k} value={k}>
                        {k === 'all' ? 'All types' : k}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="cb-device-grid" data-scroll>
                  {devices
                    .filter(
                      (d) =>
                        (room === 'all' || d.room === room) && (kind === 'all' || deviceType(d) === kind),
                    )
                    .map(deviceButton)}
                </div>
                {!devices.some(
                  (d) => (room === 'all' || d.room === room) && (kind === 'all' || deviceType(d) === kind),
                ) && <p className="cb-empty">No mapped devices of this type in this room.</p>}
                <p className="cb-muted">
                  Controls reflect the devices and capabilities currently mapped in your home.
                </p>
              </>
            )}
            {modal === 'voice' && (
              <>
                <p>Your Home Assistant voice service is not paired with this wall yet.</p>
                <p className="cb-muted">
                  Voice pairing will reuse your existing speech recognition, LLM and Pocket TTS pipeline.
                </p>
                <button className="cb-primary" onClick={close}>
                  Back to home
                </button>
              </>
            )}
            {modal === 'confirm' && (
              <>
                <p>{confirmation.message}</p>
                <div className="cb-dialog-actions">
                  <button onClick={close}>Keep it</button>
                  <button
                    className="cb-primary"
                    disabled={busy}
                    onClick={() => {
                      const action = confirmAction.current;
                      if (action) void act(action, 'Removed');
                    }}
                  >
                    Remove
                  </button>
                </div>
              </>
            )}
          </Sheet>
        )}
        <TouchKeyboard
          target={keyboard}
          onDone={() => {
            keyboard?.blur();
            setKeyboard(null);
          }}
        />
      </main>
    </div>
  );
}
