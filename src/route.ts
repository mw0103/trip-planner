import { useEffect, useState } from 'react';

export type View = 'calendar' | 'day' | 'list';
export interface Route {
  trip: string | null;
  view: View;
  date: string | null;
}

/** State lives in the hash so a copied link reopens the same trip, view and day. */
export function readRoute(hash = window.location.hash): Route {
  const p = new URLSearchParams(hash.replace(/^#/, ''));
  const v = p.get('view');
  return {
    trip: p.get('trip'),
    view: v === 'day' || v === 'list' ? v : 'calendar',
    date: p.get('date'),
  };
}

export function routeHash(r: Route): string {
  const p = new URLSearchParams();
  if (r.trip) p.set('trip', r.trip);
  p.set('view', r.view);
  if (r.date) p.set('date', r.date);
  return '#' + p.toString();
}

export function useRoute(): [Route, (r: Partial<Route>) => void] {
  const [route, setRoute] = useState(readRoute);
  useEffect(() => {
    const on = () => setRoute(readRoute());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const go = (r: Partial<Route>) => {
    const next = { ...readRoute(), ...r };
    window.location.hash = routeHash(next);
  };
  return [route, go];
}
