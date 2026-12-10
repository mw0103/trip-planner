import type { Item, Trip } from '../types';
import { calendarWeeks, fmtDay, fmtTime, WEEKDAY_LABELS } from '../dates';
import { sortByTime } from '../model';
import { CATEGORY_ICON } from './common';

const MAX_SHOWN = 3;

export function CalendarView({ trip, items, onOpenDay }: { trip: Trip; items: Item[]; onOpenDay: (d: string) => void }) {
  const weeks = calendarWeeks(trip.start, trip.end);
  const byDate = new Map<string, Item[]>();
  for (const i of items) {
    if (!i.date || i.status === 'skipped') continue;
    byDate.set(i.date, [...(byDate.get(i.date) ?? []), i]);
  }
  const unscheduled = items.filter((i) => !i.date && i.status !== 'skipped').length;

  return (
    <section>
      {unscheduled > 0 && <p className="muted hint">{unscheduled} suggestion{unscheduled === 1 ? '' : 's'} not on a day yet. Open a day to add them.</p>}
      <div className="cal" role="grid">
        {WEEKDAY_LABELS.map((w) => (
          <div key={w} className="cal-head" role="columnheader">{w}</div>
        ))}
        {weeks.flat().map((d) => {
          const inTrip = trip.days[d] !== undefined;
          const list = (byDate.get(d) ?? []).sort(sortByTime);
          if (!inTrip) return <div key={d} className="cal-cell off"><span className="cal-date">{fmtDay(d, false)}</span></div>;
          return (
            <button key={d} className="cal-cell" onClick={() => onOpenDay(d)} role="gridcell" aria-label={`${fmtDay(d)}, ${trip.days[d]}`}>
              <span className="cal-date">{fmtDay(d, false)}</span>
              <span className="cal-place">{trip.days[d]}</span>
              <ul>
                {list.slice(0, MAX_SHOWN).map((i) => (
                  <li key={i.id} className={i.status}>
                    {CATEGORY_ICON[i.category]} {i.time && <b>{fmtTime(i.time)}</b>} {i.title}
                  </li>
                ))}
                {list.length > MAX_SHOWN && <li className="more">+{list.length - MAX_SHOWN} more</li>}
              </ul>
            </button>
          );
        })}
      </div>
    </section>
  );
}
