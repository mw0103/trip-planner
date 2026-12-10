import { useMemo, useState } from 'react';
import { CATEGORIES, STATUSES, type Item, type Trip } from '../types';
import { fmtDay, fmtTime } from '../dates';
import { sameCity, tripCities } from '../model';
import { CATEGORY_ICON, CATEGORY_LABEL, InterestButton, LinkOut } from './common';

type Sort = 'date' | 'interest' | 'city' | 'newest';

interface Props {
  trip: Trip;
  items: Item[];
  me: string;
  onEdit: (i: Item) => void;
  onSave: (i: Item) => void;
  onOpenDay: (d: string) => void;
}

export function ListView({ trip, items, me, onEdit, onSave, onOpenDay }: Props) {
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [cat, setCat] = useState('');
  const [status, setStatus] = useState('');
  const [who, setWho] = useState('');
  const [onlyUnplaced, setOnlyUnplaced] = useState(false);
  const [sort, setSort] = useState<Sort>('date');

  const cities = useMemo(() => {
    const s = new Set(tripCities(trip));
    for (const i of items) if (i.city) s.add(i.city);
    return [...s];
  }, [trip, items]);
  const people = useMemo(() => [...new Set([...trip.travelers, ...items.map((i) => i.suggestedBy).filter(Boolean)])], [trip, items]);

  const shown = items
    .filter((i) => {
      const text = `${i.title} ${i.notes} ${i.city}`.toLowerCase();
      return (
        (!q || text.includes(q.toLowerCase())) &&
        (!city || sameCity(i.city, city)) &&
        (!cat || i.category === cat) &&
        (!status || i.status === status) &&
        (!who || i.suggestedBy === who || i.interested.includes(who)) &&
        (!onlyUnplaced || !i.date)
      );
    })
    .sort((a, b) => {
      if (sort === 'interest') return b.interested.length - a.interested.length || a.title.localeCompare(b.title);
      if (sort === 'city') return a.city.localeCompare(b.city) || a.title.localeCompare(b.title);
      if (sort === 'newest') return b.createdAt - a.createdAt;
      // Unplaced ideas go last when sorting by date.
      return (a.date ?? '9999').localeCompare(b.date ?? '9999') || (a.time ?? '99').localeCompare(b.time ?? '99') || a.title.localeCompare(b.title);
    });

  return (
    <section>
      <div className="filters">
        <input type="search" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        <select value={city} onChange={(e) => setCity(e.target.value)} aria-label="City">
          <option value="">All places</option>
          {cities.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category">
          <option value="">All kinds</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
          <option value="">Any status</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={who} onChange={(e) => setWho(e.target.value)} aria-label="Person">
          <option value="">Everyone</option>
          {people.map((p) => <option key={p}>{p}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort">
          <option value="date">By day</option>
          <option value="interest">Most wanted</option>
          <option value="city">By place</option>
          <option value="newest">Newest</option>
        </select>
        <label className="check"><input type="checkbox" checked={onlyUnplaced} onChange={(e) => setOnlyUnplaced(e.target.checked)} /> Not on a day yet</label>
      </div>

      <p className="muted hint">{shown.length} of {items.length} suggestions</p>
      {items.length === 0 && <p className="muted">No suggestions yet. Use + Add to put in the first one.</p>}

      <table className="list">
        <thead>
          <tr><th>Suggestion</th><th>Place</th><th>When</th><th>Status</th><th>Want to go</th></tr>
        </thead>
        <tbody>
          {shown.map((i) => (
            <tr key={i.id} className={i.status}>
              <td>
                <button className="link strong" onClick={() => onEdit(i)}>{CATEGORY_ICON[i.category]} {i.title}</button>
                <div className="row-meta">{i.suggestedBy && `${i.suggestedBy}'s idea`} <LinkOut href={i.link} /></div>
                {i.notes && <div className="row-notes">{i.notes}</div>}
              </td>
              <td>{i.city}</td>
              <td>
                {i.date ? <button className="link" onClick={() => onOpenDay(i.date!)}>{fmtDay(i.date)}{i.time ? `, ${fmtTime(i.time)}` : ''}</button> : <span className="muted">Not yet</span>}
              </td>
              <td><span className={`pill ${i.status}`}>{i.status}</span></td>
              <td><InterestButton item={i} me={me} onSave={onSave} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
