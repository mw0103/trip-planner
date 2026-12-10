import type { Item, Trip } from './types';

/** "Kyoto → Osaka" yields both places, so ideas for either city show up on that travel day. */
export function placesOf(label: string | undefined): string[] {
  if (!label) return [];
  return label
    .split(/→|->|\//)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function tripCities(trip: Trip | null): string[] {
  if (!trip) return [];
  const seen = new Set<string>();
  for (const label of Object.values(trip.days)) for (const p of placesOf(label)) seen.add(p);
  return [...seen];
}

export function sameCity(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

/** Last writer wins per item; good enough for three people editing different suggestions. */
export function mergeItems(current: Item[], incoming: Item[]): Item[] {
  const byId = new Map(current.map((i) => [i.id, i]));
  for (const inc of incoming) {
    const cur = byId.get(inc.id);
    if (!cur || inc.updatedAt > cur.updatedAt) byId.set(inc.id, inc);
  }
  return [...byId.values()];
}

export function sortByTime(a: Item, b: Item): number {
  // Untimed items sort after timed ones on the same day.
  const ta = a.time ?? '99:99';
  const tb = b.time ?? '99:99';
  return ta.localeCompare(tb) || a.title.localeCompare(b.title);
}

export function visible(items: Item[]): Item[] {
  return items.filter((i) => !i.deleted);
}

export function newId(): string {
  return crypto.randomUUID();
}

/** 24 random bytes, URL-safe: the share link's key is the only thing guarding a trip. */
export function newTripKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function isValidItem(x: unknown): x is Item {
  const i = x as Item;
  return !!i && typeof i.id === 'string' && typeof i.title === 'string' && typeof i.updatedAt === 'number';
}

/** Fills fields an older or hand-edited record may lack, so the views never see undefined. */
export function normalizeItem(i: Partial<Item> & Pick<Item, 'id' | 'title' | 'updatedAt'>): Item {
  const base: Item = {
    id: i.id,
    title: i.title,
    updatedAt: i.updatedAt,
    category: 'other',
    city: '',
    notes: '',
    link: '',
    suggestedBy: '',
    date: null,
    time: null,
    durationMin: null,
    status: 'idea',
    interested: [],
    createdAt: i.updatedAt,
  };
  const out = { ...base, ...i } as Item;
  if (!Array.isArray(out.interested)) out.interested = [];
  return out;
}
