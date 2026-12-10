import { beforeAll, describe, expect, it } from 'vitest';
import { LocalStore } from './local';
import { normalizeItem } from '../model';
import type { TripData } from '../types';

class MemStorage {
  private m = new Map<string, string>();
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { this.m.set(k, v); }
}

beforeAll(() => {
  // LocalStore listens for cross-tab storage events; node has no window.
  (globalThis as { window?: unknown }).window ??= { addEventListener() {}, removeEventListener() {} };
});

describe('LocalStore', () => {
  it('saves items and tells subscribers', async () => {
    const s = new LocalStore('t', new MemStorage() as unknown as Storage);
    const seen: TripData[] = [];
    s.subscribe((d) => seen.push(d));
    await s.saveItem(normalizeItem({ id: '1', title: 'Dotonbori', updatedAt: 1 }));
    await s.saveItem(normalizeItem({ id: '1', title: 'Dotonbori at night', updatedAt: 2 }));
    const last = seen.at(-1)!;
    expect(last.items).toHaveLength(1);
    expect(last.items[0].title).toBe('Dotonbori at night');
  });
  it('starts empty when storage holds junk', () => {
    const mem = new MemStorage();
    mem.setItem('tripplanner:v1:t', '{not json');
    const s = new LocalStore('t', mem as unknown as Storage);
    let got: TripData | null = null;
    s.subscribe((d) => (got = d));
    expect(got).toEqual({ trip: null, items: [] });
  });
});
