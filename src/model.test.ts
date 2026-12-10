import { describe, expect, it } from 'vitest';
import type { Item } from './types';
import { mergeItems, newTripKey, normalizeItem, placesOf, sortByTime } from './model';

const item = (id: string, updatedAt: number, extra: Partial<Item> = {}): Item =>
  normalizeItem({ id, title: id, updatedAt, ...extra });

describe('mergeItems', () => {
  it('keeps the newer copy of each item', () => {
    const merged = mergeItems([item('a', 2, { notes: 'new' })], [item('a', 1, { notes: 'old' }), item('b', 1)]);
    expect(merged.find((i) => i.id === 'a')!.notes).toBe('new');
    expect(merged.map((i) => i.id).sort()).toEqual(['a', 'b']);
  });
  it('lets a newer delete win over an older live copy', () => {
    const merged = mergeItems([item('a', 1)], [item('a', 5, { deleted: true })]);
    expect(merged[0].deleted).toBe(true);
  });
  it('ignores an equal-timestamp copy so a re-import is a no-op', () => {
    const cur = item('a', 3, { notes: 'mine' });
    expect(mergeItems([cur], [item('a', 3, { notes: 'theirs' })])[0].notes).toBe('mine');
  });
});

describe('placesOf', () => {
  it('splits travel days into both cities', () => {
    expect(placesOf('Kyoto → Osaka')).toEqual(['Kyoto', 'Osaka']);
    expect(placesOf('Nagoya -> Matsumoto -> Shibu Onsen')).toEqual(['Nagoya', 'Matsumoto', 'Shibu Onsen']);
    expect(placesOf('')).toEqual([]);
  });
});

describe('normalizeItem', () => {
  it('fills missing fields and repairs a bad interested list', () => {
    const n = normalizeItem({ id: 'x', title: 'X', updatedAt: 1, interested: 'nope' as unknown as string[] });
    expect(n.interested).toEqual([]);
    expect(n.date).toBeNull();
    expect(n.status).toBe('idea');
  });
});

describe('sortByTime', () => {
  it('puts untimed items after timed ones', () => {
    const list = [item('any', 1), item('late', 1, { time: '19:00' }), item('early', 1, { time: '08:30' })];
    expect(list.sort(sortByTime).map((i) => i.id)).toEqual(['early', 'late', 'any']);
  });
});

describe('newTripKey', () => {
  it('is long, URL-safe and not repeated', () => {
    const a = newTripKey();
    expect(a).toMatch(/^[A-Za-z0-9_-]{32}$/);
    expect(newTripKey()).not.toBe(a);
  });
});
