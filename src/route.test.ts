import { describe, expect, it } from 'vitest';
import { readRoute, routeHash } from './route';

describe('route', () => {
  it('round-trips through the hash', () => {
    const r = { trip: 'abc_-1', view: 'day' as const, date: '2027-03-02' };
    expect(readRoute(routeHash(r))).toEqual(r);
  });
  it('falls back to the calendar for unknown views', () => {
    expect(readRoute('#view=nope').view).toBe('calendar');
  });
});
