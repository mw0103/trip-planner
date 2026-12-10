import { useState, type FormEvent } from 'react';
import { CATEGORIES, STATUSES, type Category, type Item, type Status, type Trip } from '../types';
import { dayRange, fmtDay } from '../dates';
import { newId, placesOf, tripCities } from '../model';
import { CATEGORY_LABEL } from './common';

interface Props {
  trip: Trip;
  item: Item | null;
  defaultDate: string | null;
  me: string;
  onSave: (i: Item) => void;
  onClose: () => void;
}

export function ItemEditor({ trip, item, defaultDate, me, onSave, onClose }: Props) {
  const isNew = !item;
  const [f, setF] = useState<Item>(
    item ?? {
      id: newId(),
      title: '',
      category: 'food',
      city: defaultDate ? (placesOf(trip.days[defaultDate]).at(-1) ?? '') : '',
      notes: '',
      link: '',
      suggestedBy: me,
      date: defaultDate,
      time: null,
      durationMin: null,
      status: defaultDate ? 'planned' : 'idea',
      interested: [me],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    },
  );
  const set = <K extends keyof Item>(k: K, v: Item[K]) => setF((x) => ({ ...x, [k]: v }));
  const days = dayRange(trip.start, trip.end);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!f.title.trim()) return;
    onSave({ ...f, title: f.title.trim(), city: f.city.trim(), link: f.link.trim() });
  };

  return (
    <div className="modal-back" onClick={onClose}>
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={submit} aria-label={isNew ? 'Add a suggestion' : 'Edit suggestion'}>
        <h2>{isNew ? 'Add a suggestion' : 'Edit suggestion'}</h2>
        <label>What
          <input autoFocus required value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Fushimi Inari at sunrise" />
        </label>
        <div className="grid2">
          <label>Kind
            <select value={f.category} onChange={(e) => set('category', e.target.value as Category)}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
            </select>
          </label>
          <label>Where
            <input list="cities" value={f.city} onChange={(e) => set('city', e.target.value)} placeholder="City" />
            <datalist id="cities">{tripCities(trip).map((c) => <option key={c} value={c} />)}</datalist>
          </label>
        </div>
        <div className="grid3">
          <label>Day
            <select value={f.date ?? ''} onChange={(e) => {
              const d = e.target.value || null;
              setF((x) => ({ ...x, date: d, time: d ? x.time : null, status: d && x.status === 'idea' ? 'planned' : !d && x.status === 'planned' ? 'idea' : x.status }));
            }}>
              <option value="">Not on a day yet</option>
              {days.map((d) => <option key={d} value={d}>{fmtDay(d)} · {trip.days[d]}</option>)}
            </select>
          </label>
          <label>Time
            <input type="time" value={f.time ?? ''} disabled={!f.date} onChange={(e) => set('time', e.target.value || null)} />
          </label>
          <label>Minutes
            <input type="number" min={0} step={15} value={f.durationMin ?? ''} onChange={(e) => set('durationMin', e.target.value ? Number(e.target.value) : null)} />
          </label>
        </div>
        <label>Link
          <input type="url" value={f.link} onChange={(e) => set('link', e.target.value)} placeholder="https://" />
        </label>
        <label>Notes
          <textarea rows={3} value={f.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Why, hours, needs a reservation…" />
        </label>
        <div className="grid2">
          <label>Status
            <select value={f.status} onChange={(e) => set('status', e.target.value as Status)}>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label>Suggested by
            <input value={f.suggestedBy} onChange={(e) => set('suggestedBy', e.target.value)} />
          </label>
        </div>
        <div className="modal-actions">
          {!isNew && (
            <button type="button" className="danger" onClick={() => {
              if (confirm(`Remove "${f.title}" for everyone?`)) onSave({ ...f, deleted: true });
            }}>Remove</button>
          )}
          <span className="spacer" />
          <button type="button" onClick={onClose}>Cancel</button>
          <button type="submit" className="primary">{isNew ? 'Add' : 'Save'}</button>
        </div>
      </form>
    </div>
  );
}
