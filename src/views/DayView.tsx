import type { Item, Trip } from '../types';
import { addDays, fmtDay, fmtTime } from '../dates';
import { placesOf, sameCity, sortByTime } from '../model';
import { CATEGORY_ICON, InterestButton, LinkOut } from './common';

interface Props {
  trip: Trip;
  items: Item[];
  date: string;
  me: string;
  onChangeDate: (d: string) => void;
  onEdit: (i: Item) => void;
  onAdd: () => void;
  onSave: (i: Item) => void;
}

export function DayView({ trip, items, date, me, onChangeDate, onEdit, onAdd, onSave }: Props) {
  const prev = addDays(date, -1);
  const next = addDays(date, 1);
  const label = trip.days[date] ?? '';
  const places = placesOf(label);
  const today = items.filter((i) => i.date === date && i.status !== 'skipped').sort(sortByTime);
  const timed = today.filter((i) => i.time);
  const anytime = today.filter((i) => !i.time);
  // Ideas for this day's city first; that's what you're choosing between when you plan a day.
  const nearby = items
    .filter((i) => !i.date && i.status !== 'skipped' && places.some((p) => sameCity(p, i.city)))
    .sort((a, b) => b.interested.length - a.interested.length || a.title.localeCompare(b.title));

  return (
    <section className="day">
      <div className="day-nav">
        <button disabled={trip.days[prev] === undefined} onClick={() => onChangeDate(prev)} aria-label="Previous day">‹</button>
        <div>
          <h2>{fmtDay(date)}</h2>
          <p className="muted">{label || 'No place set'}</p>
        </div>
        <button disabled={trip.days[next] === undefined} onClick={() => onChangeDate(next)} aria-label="Next day">›</button>
      </div>

      <div className="day-cols">
        <div>
          <h3>Plan for the day</h3>
          {today.length === 0 && (
            <p className="muted">Nothing planned yet. Pick from the ideas, or <button className="link" onClick={onAdd}>add something</button>.</p>
          )}
          <ol className="timeline">
            {timed.map((i) => <Row key={i.id} item={i} me={me} onEdit={onEdit} onSave={onSave} scheduled />)}
          </ol>
          {anytime.length > 0 && (
            <>
              <h4>Any time</h4>
              <ol className="timeline">
                {anytime.map((i) => <Row key={i.id} item={i} me={me} onEdit={onEdit} onSave={onSave} scheduled />)}
              </ol>
            </>
          )}
        </div>
        <div>
          <h3>Ideas for {places.join(' and ') || 'this day'}</h3>
          {nearby.length === 0 && <p className="muted">No unplaced ideas for {places.join(' or ') || 'here'}.</p>}
          <ul className="ideas">
            {nearby.map((i) => (
              <Row key={i.id} item={i} me={me} onEdit={onEdit} onSave={onSave} addTo={() => onSave({ ...i, date, status: i.status === 'idea' ? 'planned' : i.status })} />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Row({ item, me, onEdit, onSave, scheduled, addTo }: {
  item: Item;
  me: string;
  onEdit: (i: Item) => void;
  onSave: (i: Item) => void;
  scheduled?: boolean;
  addTo?: () => void;
}) {
  return (
    <li className={`row ${item.status}`}>
      {scheduled && <span className="time">{item.time ? fmtTime(item.time) : ''}</span>}
      <button className="row-main" onClick={() => onEdit(item)}>
        <span className="row-title">{CATEGORY_ICON[item.category]} {item.title}</span>
        <span className="row-meta">
          {item.suggestedBy && `${item.suggestedBy}'s idea`}
          {item.durationMin ? ` · ${item.durationMin} min` : ''}
          {item.status === 'booked' ? ' · booked' : ''}
        </span>
        {item.notes && <span className="row-notes">{item.notes}</span>}
      </button>
      <div className="row-side">
        <LinkOut href={item.link} />
        <InterestButton item={item} me={me} onSave={onSave} />
        {addTo && <button className="small" onClick={addTo}>Add to day</button>}
        {scheduled && <button className="small ghost" onClick={() => onSave({ ...item, date: null, time: null, status: item.status === 'planned' ? 'idea' : item.status })} title="Move back to ideas">Unplan</button>}
      </div>
    </li>
  );
}
