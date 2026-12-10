import { useEffect, useMemo, useRef, useState } from 'react';
import type { Item, Trip, TripData } from './types';
import { firebaseConfig, LOCAL_KEY, openStore, type TripStore } from './store';
import { useRoute } from './route';
import { isValidItem, mergeItems, newTripKey, normalizeItem, visible } from './model';
import { CalendarView } from './views/CalendarView';
import { DayView } from './views/DayView';
import { ListView } from './views/ListView';
import { ItemEditor } from './views/ItemEditor';
import { TripEditor } from './views/TripEditor';
import { WhoAreYou } from './views/WhoAreYou';

const ME_KEY = 'tripplanner:me';
const LAST_TRIP_KEY = 'tripplanner:lastTrip';
const shared = firebaseConfig() !== null;

type Editing = { item: Item | null; date: string | null } | null;

export function App() {
  const [route, go] = useRoute();
  const tripKey = shared ? route.trip : LOCAL_KEY;

  // A shared link opened once is remembered, so the bare site URL takes you back to it.
  useEffect(() => {
    if (!shared) return;
    if (route.trip) localStorage.setItem(LAST_TRIP_KEY, route.trip);
    else {
      const last = localStorage.getItem(LAST_TRIP_KEY);
      if (last) go({ trip: last });
    }
  }, [route.trip]);

  if (!tripKey) return <Welcome onStart={() => go({ trip: newTripKey(), view: 'calendar' })} />;
  return <TripApp key={tripKey} tripKey={tripKey} />;
}

function TripApp({ tripKey }: { tripKey: string }) {
  const [route, go] = useRoute();
  const [store, setStore] = useState<TripStore | null>(null);
  const [data, setData] = useState<TripData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [me, setMeState] = useState(() => localStorage.getItem(ME_KEY) ?? '');
  const [editing, setEditing] = useState<Editing>(null);
  const [editingTrip, setEditingTrip] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let unsub = () => {};
    let cancelled = false;
    openStore(tripKey)
      .then((s) => {
        if (cancelled) return;
        setStore(s);
        unsub = s.subscribe(setData, (e) => setError(e.message));
      })
      .catch((e: Error) => setError(e.message));
    return () => {
      cancelled = true;
      unsub();
    };
  }, [tripKey]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const items = useMemo(() => visible(data?.items ?? []), [data]);

  if (error) return <div className="center"><p className="error">Couldn't load the trip: {error}</p></div>;
  if (!store || !data) return <div className="center"><p className="muted">Loading…</p></div>;

  const trip = data.trip;
  const run = (p: Promise<void>) => p.catch((e: Error) => setToast(`Didn't save: ${e.message}`));

  const saveTrip = (t: Trip) => run(store.saveTrip({ ...t, updatedAt: Date.now() }));
  const saveItem = (i: Item) => run(store.saveItem({ ...i, updatedAt: Date.now() }));

  const setMe = (name: string) => {
    localStorage.setItem(ME_KEY, name);
    setMeState(name);
    if (trip && !trip.travelers.includes(name)) saveTrip({ ...trip, travelers: [...trip.travelers, name] });
  };

  const importJson = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as Partial<TripData>;
      const incoming = (parsed.items ?? []).filter(isValidItem).map(normalizeItem);
      // Only newer copies win, so importing an old export can't undo anyone's edits.
      const merged = mergeItems(data.items, incoming);
      const changed = merged.filter((m) => !data.items.some((c) => c.id === m.id && c.updatedAt === m.updatedAt));
      for (const i of changed) await store.saveItem(i);
      if (parsed.trip && (!trip || (parsed.trip.updatedAt ?? 0) > trip.updatedAt)) await store.saveTrip(parsed.trip);
      setToast(`Imported ${changed.length} suggestion${changed.length === 1 ? '' : 's'}`);
    } catch (e) {
      setToast(`Couldn't read that file: ${(e as Error).message}`);
    }
  };

  const fileInput = (
    <input
      ref={fileRef}
      type="file"
      accept="application/json"
      hidden
      onChange={(e) => {
        const f = e.target.files?.[0];
        if (f) importJson(f);
        e.target.value = '';
      }}
    />
  );

  if (!trip || editingTrip) {
    return (
      <>
      {fileInput}
      <TripEditor
        trip={trip}
        onImport={trip ? undefined : () => fileRef.current?.click()}
        onCancel={trip ? () => setEditingTrip(false) : undefined}
        onSave={async (t) => {
          await saveTrip(t);
          setEditingTrip(false);
        }}
      />
      </>
    );
  }
  if (!me) return <WhoAreYou travelers={trip.travelers} onPick={setMe} />;

  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ trip, items: data.items }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'trip-planner-export.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const copyLink = async () => {
    await navigator.clipboard.writeText(window.location.href.split('#')[0] + `#trip=${tripKey}`);
    setToast('Share link copied');
  };

  const date = route.date && trip.days[route.date] !== undefined ? route.date : trip.start;

  return (
    <div className="app">
      <header className="top">
        <div className="title">
          <h1>{trip.name}</h1>
          <span className={`badge ${store.mode}`}>{store.mode === 'shared' ? 'Shared' : 'This device only'}</span>
        </div>
        <nav className="tabs" aria-label="Views">
          {(['calendar', 'day', 'list'] as const).map((v) => (
            <button key={v} className={route.view === v ? 'active' : ''} onClick={() => go({ view: v })}>
              {v === 'calendar' ? 'Calendar' : v === 'day' ? 'Day' : 'All suggestions'}
            </button>
          ))}
        </nav>
        <div className="actions">
          <button className="primary" onClick={() => setEditing({ item: null, date: route.view === 'day' ? date : null })}>
            + Add
          </button>
          <details className="menu">
            <summary aria-label="More">⋯</summary>
            <div className="menu-pop">
              <button onClick={() => setMeState('')}>Not {me}?</button>
              <button onClick={() => setEditingTrip(true)}>Trip dates and places</button>
              {store.mode === 'shared' && <button onClick={copyLink}>Copy share link</button>}
              <button onClick={exportJson}>Export to file</button>
              <button onClick={() => fileRef.current?.click()}>Import from file</button>
            </div>
          </details>
          {fileInput}
        </div>
      </header>

      <main>
        {route.view === 'calendar' && (
          <CalendarView trip={trip} items={items} onOpenDay={(d) => go({ view: 'day', date: d })} />
        )}
        {route.view === 'day' && (
          <DayView
            trip={trip}
            items={items}
            date={date}
            me={me}
            onChangeDate={(d) => go({ date: d })}
            onEdit={(item) => setEditing({ item, date: null })}
            onAdd={() => setEditing({ item: null, date })}
            onSave={saveItem}
          />
        )}
        {route.view === 'list' && (
          <ListView
            trip={trip}
            items={items}
            me={me}
            onEdit={(item) => setEditing({ item, date: null })}
            onSave={saveItem}
            onOpenDay={(d) => go({ view: 'day', date: d })}
          />
        )}
      </main>

      {editing && (
        <ItemEditor
          trip={trip}
          item={editing.item}
          defaultDate={editing.date}
          me={me}
          onClose={() => setEditing(null)}
          onSave={(i) => {
            saveItem(i);
            setEditing(null);
          }}
        />
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

function Welcome({ onStart }: { onStart: () => void }) {
  return (
    <div className="center">
      <div className="card narrow">
        <h1>Trip planner</h1>
        <p>If someone sent you a link to their trip, open that link instead.</p>
        <button className="primary" onClick={onStart}>Start a new trip</button>
      </div>
    </div>
  );
}
