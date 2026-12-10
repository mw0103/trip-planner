import { useState, type FormEvent } from 'react';
import type { Trip } from '../types';
import { dayRange, fmtDay } from '../dates';

interface Props {
  trip: Trip | null;
  onSave: (t: Trip) => Promise<void>;
  onCancel?: () => void;
  onImport?: () => void;
}

export function TripEditor({ trip, onSave, onCancel, onImport }: Props) {
  const [name, setName] = useState(trip?.name ?? '');
  const [start, setStart] = useState(trip?.start ?? '');
  const [end, setEnd] = useState(trip?.end ?? '');
  const [days, setDays] = useState<Record<string, string>>(trip?.days ?? {});
  const range = dayRange(start, end);

  // Filling one day carries forward to the following empty days, since stays usually span several nights.
  const setDay = (d: string, v: string) => {
    setDays((cur) => {
      const next = { ...cur, [d]: v };
      for (const later of range.slice(range.indexOf(d) + 1)) {
        if (cur[later]) break;
        next[later] = v;
      }
      return next;
    });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || range.length === 0) return;
    const kept: Record<string, string> = {};
    for (const d of range) kept[d] = (days[d] ?? '').trim();
    await onSave({ name: name.trim(), start, end, days: kept, travelers: trip?.travelers ?? [], updatedAt: Date.now() });
  };

  return (
    <div className="center">
      <form className="card" onSubmit={submit}>
        <h1>{trip ? 'Trip dates and places' : 'Set up the trip'}</h1>
        <label>Trip name
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Japan, March" />
        </label>
        <div className="grid2">
          <label>First day <input type="date" required value={start} onChange={(e) => setStart(e.target.value)} /></label>
          <label>Last day <input type="date" required value={end} min={start} onChange={(e) => setEnd(e.target.value)} /></label>
        </div>
        {range.length > 0 && (
          <>
            <p className="muted">Where you'll be each day. Use an arrow for travel days, like "Kyoto → Osaka".</p>
            <div className="days-edit">
              {range.map((d) => (
                <label key={d} className="inline">
                  <span>{fmtDay(d)}</span>
                  <input value={days[d] ?? ''} onChange={(e) => setDay(d, e.target.value)} placeholder="City" />
                </label>
              ))}
            </div>
          </>
        )}
        <div className="modal-actions">
          {onImport && <button type="button" onClick={onImport}>Start from a file</button>}
          <span className="spacer" />
          {onCancel && <button type="button" onClick={onCancel}>Cancel</button>}
          <button type="submit" className="primary">Save</button>
        </div>
      </form>
    </div>
  );
}
