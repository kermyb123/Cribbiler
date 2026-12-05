import { calendarDays, type WallEvent } from './model.ts';

type Props = {
  selected: string;
  today: string;
  eventsFor: (day: string) => WallEvent[];
  labelFor: (event: WallEvent) => string;
  classFor: (event: WallEvent) => string;
  onDay: (day: string) => void;
};

/** Month is a compact overview. Each full-size day opens the unchanged detailed agenda. */
export function MonthCalendar({ selected, today, eventsFor, labelFor, classFor, onDay }: Props) {
  const days = calendarDays(selected, 'month');
  const weeks = days.length / 7;
  const limit = 8 - weeks; // 4/5/6-week months show 4/3/2 summaries in the same wall space.
  return (
    <div className="cb-month-view">
      <div className="cb-month-weekdays" aria-hidden="true">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div className="cb-calendar cb-month" style={{ gridTemplateRows: `repeat(${weeks}, minmax(0, 1fr))` }}>
        {days.map((day) => {
          const events = eventsFor(day),
            extra = Math.max(0, events.length - limit);
          const label = new Date(day + 'T12:00:00Z').toLocaleDateString('en-US', {
            timeZone: 'UTC',
            weekday: 'long',
            month: 'long',
            day: 'numeric',
            year: 'numeric',
          });
          return (
            <button
              key={day}
              type="button"
              className={
                'cb-card cb-month-day' +
                (day === today ? ' cb-today' : '') +
                (day.slice(0, 7) !== selected.slice(0, 7) ? ' cb-other-month' : '')
              }
              aria-label={`Open ${label}: ${events.length} ${events.length === 1 ? 'event' : 'events'}`}
              aria-current={day === today ? 'date' : undefined}
              onClick={() => onDay(day)}
            >
              <span className="cb-month-date">
                <time dateTime={day}>{Number(day.slice(-2))}</time>
                {extra > 0 && <span className="cb-month-more">+{extra} more</span>}
              </span>
              <span className="cb-month-events">
                {events.slice(0, limit).map((event) => (
                  <span
                    key={event.id}
                    className={'cb-month-event' + classFor(event)}
                    title={labelFor(event) + ' — ' + event.title}
                  >
                    <time>
                      {labelFor(event)
                        .replace(/:00(?=\s)/, '')
                        .replace(/\s*AM$/, 'a')
                        .replace(/\s*PM$/, 'p')}
                    </time>
                    <strong>{event.title}</strong>
                  </span>
                ))}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
