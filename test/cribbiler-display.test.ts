import { test, expect } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MonthCalendar } from '../client/src/cribbiler/MonthCalendar.tsx';
import { advanceFrame, continueFrame } from '../client/src/cribbiler/frame.ts';
import { displayPrefs, SLIDE_INTERVALS, type WallEvent } from '../client/src/cribbiler/model.ts';

test('all photo intervals survive persisted preferences and invalid values fall back', () => {
  expect(SLIDE_INTERVALS.map(([s]) => s)).toEqual([5, 15, 30, 60, 300, 900, 1800]);
  for (const [slide] of SLIDE_INTERVALS)
    expect(displayPrefs(JSON.parse(JSON.stringify({ slide }))).slide).toBe(slide);
  for (const slide of [0, -5, 301, '300', null]) expect(displayPrefs({ slide }).slide).toBe(30);
});

test('hold freezes photo and task cadence; continue grants a full interval after a long hold', () => {
  const start = { index: 4, photos: 2, reminder: false, at: 1000 };
  const prefs = displayPrefs({ slide: 5, taskEvery: 3 });
  expect(advanceFrame(start, 900000, prefs, true, true)).toBe(start);
  const resumed = continueFrame(start, 900000, 1);
  expect(advanceFrame(resumed, 904999, prefs, true, false)).toBe(resumed);
  const next = advanceFrame(resumed, 905000, prefs, true, false);
  expect(next).toEqual({ index: 2, photos: 3, reminder: true, at: 905000 });
  expect(advanceFrame(next, 917000, prefs, true, false)).toEqual({ ...next, reminder: false, at: 917000 });
  expect(continueFrame(start, 900000, -1).index).toBe(0);
  expect(advanceFrame(resumed, 905000, prefs, false, false).reminder).toBe(false);
});

for (const [month, days, summaries] of [
  ['2026-02-10', 28, 4],
  ['2026-12-10', 35, 3],
  ['2026-08-10', 42, 2],
] as const) {
  test(`${days}-day month preview budgets busy days and keeps the full count accessible`, () => {
    const events = Array.from(
      { length: 7 },
      (_, i) => ({ id: String(i), title: 'Long family event ' + i }) as WallEvent,
    );
    const html = renderToStaticMarkup(
      createElement(MonthCalendar, {
        selected: month,
        today: month,
        eventsFor: () => events,
        labelFor: () => '9:00 AM',
        classFor: () => '',
        onDay: () => {},
      }),
    );
    expect((html.match(/<button/g) ?? []).length).toBe(days);
    expect((html.match(/class="cb-month-event"/g) ?? []).length).toBe(days * summaries);
    expect((html.match(new RegExp('\\+' + (7 - summaries) + ' more', 'g')) ?? []).length).toBe(days);
    expect(html).toContain(': 7 events');
    expect(html).toContain('9a');
    let depth = 0;
    for (const tag of html.match(/<\/?button\b[^>]*>/g) ?? []) {
      depth += tag.startsWith('</') ? -1 : 1;
      expect(depth).toBeLessThanOrEqual(1);
    }
    expect(depth).toBe(0);
    const empty = renderToStaticMarkup(
      createElement(MonthCalendar, {
        selected: month,
        today: month,
        eventsFor: () => [],
        labelFor: () => '',
        classFor: () => '',
        onDay: () => {},
      }),
    );
    expect(empty).toContain(': 0 events');
    expect(empty).not.toContain('cb-month-more');
  });
}
