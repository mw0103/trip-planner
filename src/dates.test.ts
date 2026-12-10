import { describe, expect, it } from 'vitest';
import { addDays, calendarWeeks, dayRange, fmtDay, fmtTime } from './dates';

describe('dates', () => {
  it('crosses the end of February in a non-leap year', () => {
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
  });
  it('includes both ends of the range', () => {
    const r = dayRange('2027-02-26', '2027-03-14');
    expect(r[0]).toBe('2027-02-26');
    expect(r.at(-1)).toBe('2027-03-14');
    expect(r).toHaveLength(17);
  });
  it('returns nothing for an inverted range', () => {
    expect(dayRange('2027-03-14', '2027-02-26')).toEqual([]);
  });
  it('pads calendar weeks to Sunday through Saturday', () => {
    const w = calendarWeeks('2027-02-26', '2027-03-14');
    expect(w[0][0]).toBe('2027-02-21'); // Sunday before Fri Feb 26
    expect(w.at(-1)!.at(-1)).toBe('2027-03-20'); // Saturday after Sun Mar 14
    expect(w.every((wk) => wk.length === 7)).toBe(true);
  });
  it('formats days and times for people', () => {
    expect(fmtDay('2027-03-05')).toBe('Fri Mar 5');
    expect(fmtTime('00:30')).toBe('12:30 AM');
    expect(fmtTime('13:00')).toBe('1 PM');
    expect(fmtTime(null)).toBe('');
  });
});
