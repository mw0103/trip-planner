// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { App } from './App';
import { addDays } from './dates';
import type { TripData } from './types';

// A trip shaped like the real one, built here so the test doesn't depend on files outside the repo.
function fixture(): TripData {
  const days: Record<string, string> = {};
  const legs: [string, number][] = [['Tokyo', 1], ['Tokyo → Kyoto', 1], ['Kyoto', 2], ['Kyoto → Osaka', 1], ['Osaka', 1], ['Osaka → Nagoya', 1], ['Nagoya → Matsumoto → Shibu Onsen', 1], ['Shibu Onsen', 1], ['Shibu Onsen → Tokyo', 1], ['Tokyo', 7]];
  let d = '2027-02-26';
  for (const [place, n] of legs) for (let i = 0; i < n; i++) { days[d] = place; d = addDays(d, 1); }
  const idea = (id: string, title: string, city: string) => ({
    id, title, city, category: 'food' as const, notes: '', link: '', suggestedBy: 'Madison', date: null, time: null,
    durationMin: null, status: 'idea' as const, interested: ['Madison'], createdAt: 1, updatedAt: 1,
  });
  return {
    trip: { name: 'Japan, March 2027', start: '2027-02-26', end: '2027-03-14', days, travelers: ['Madison'], updatedAt: 1 },
    items: [idea('a', 'Dotonbori', 'Osaka'), idea('b', 'Zauo Namba', 'Osaka'), idea('c', 'Torisawa', 'Tokyo'), idea('d', 'Saryo Tesshin', 'Kyoto')],
  };
}

const KEY = 'tripplanner:v1:local';
const stored = () => JSON.parse(localStorage.getItem(KEY)!) as TripData;

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem(KEY, JSON.stringify(fixture()));
  localStorage.setItem('tripplanner:me', 'Tessa');
  window.location.hash = '';
  window.confirm = () => true;
});
afterEach(cleanup);

describe('trip planner', () => {
  it('shows every trip day on the calendar with its place', async () => {
    render(<App />);
    const cells = await screen.findAllByRole('gridcell');
    expect(cells).toHaveLength(17);
    expect(cells[0].getAttribute('aria-label')).toBe('Fri Feb 26, Tokyo');
    expect(screen.getByText(/4 suggestions not on a day yet/)).toBeTruthy();
  });

  it('puts an idea on a day from the day view, and the calendar shows it', async () => {
    const user = userEvent.setup();
    window.location.hash = '#view=day&date=2027-03-03';
    render(<App />);
    await screen.findByRole('heading', { name: 'Wed Mar 3' });
    // Only Osaka ideas are offered on an Osaka day.
    const ideas = screen.getByRole('heading', { name: 'Ideas for Osaka' }).parentElement!;
    expect(within(ideas).queryByText(/Torisawa/)).toBeNull();
    const dotonbori = within(ideas).getByText(/Dotonbori/).closest('li')!;
    await user.click(within(dotonbori).getByRole('button', { name: 'Add to day' }));

    const saved = stored().items.find((i) => i.id === 'a')!;
    expect(saved.date).toBe('2027-03-03');
    expect(saved.status).toBe('planned');

    await user.click(screen.getByRole('button', { name: 'Calendar' }));
    const cell = await screen.findByRole('gridcell', { name: 'Wed Mar 3, Osaka' });
    expect(within(cell).getByText(/Dotonbori/)).toBeTruthy();
  });

  it('shows both cities on a travel day', async () => {
    window.location.hash = '#view=day&date=2027-03-02';
    render(<App />);
    await screen.findByRole('heading', { name: 'Ideas for Kyoto and Osaka' });
    expect(screen.getByText(/Saryo Tesshin/)).toBeTruthy();
    expect(screen.getByText(/Zauo Namba/)).toBeTruthy();
  });

  it('adds a suggestion with the current person as its author', async () => {
    const user = userEvent.setup();
    window.location.hash = '#view=list';
    render(<App />);
    await user.click(await screen.findByRole('button', { name: '+ Add' }));
    const form = screen.getByRole('form', { name: 'Add a suggestion' });
    await user.type(within(form).getByLabelText('What'), 'teamLab Planets');
    await user.type(within(form).getByLabelText('Where'), 'Tokyo');
    await user.click(within(form).getByRole('button', { name: 'Add' }));

    const added = stored().items.find((i) => i.title === 'teamLab Planets')!;
    expect(added.suggestedBy).toBe('Tessa');
    expect(added.interested).toEqual(['Tessa']);
    expect(added.date).toBeNull();
    expect(await screen.findByText(/teamLab Planets/)).toBeTruthy();
  });

  it('filters the list by place and counts what it shows', async () => {
    const user = userEvent.setup();
    window.location.hash = '#view=list';
    render(<App />);
    await user.selectOptions(await screen.findByLabelText('City'), 'Osaka');
    expect(screen.getByText('2 of 4 suggestions')).toBeTruthy();
  });

  it('records who wants to go, and removing hides an item for everyone', async () => {
    const user = userEvent.setup();
    window.location.hash = '#view=list';
    render(<App />);
    const row = (await screen.findByText(/Torisawa/)).closest('tr')!;
    await user.click(within(row).getByRole('button', { pressed: false }));
    expect(stored().items.find((i) => i.id === 'c')!.interested).toEqual(['Madison', 'Tessa']);

    await user.click(within(screen.getByText(/Torisawa/).closest('tr')!).getByRole('button', { name: /Torisawa/ }));
    await user.click(screen.getByRole('button', { name: 'Remove' }));
    expect(stored().items.find((i) => i.id === 'c')!.deleted).toBe(true);
    expect(screen.queryByText(/Torisawa/)).toBeNull();
  });

  it('asks who you are before showing the trip', async () => {
    localStorage.removeItem('tripplanner:me');
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Madison' }));
    expect(await screen.findByRole('heading', { name: 'Japan, March 2027' })).toBeTruthy();
  });

  it('starts a new trip from an exported file', async () => {
    localStorage.clear();
    localStorage.setItem('tripplanner:me', 'Madison');
    const user = userEvent.setup();
    const { container } = render(<App />);
    await screen.findByRole('heading', { name: 'Set up the trip' });
    const file = new File([JSON.stringify(fixture())], 'trip.json', { type: 'application/json' });
    await user.upload(container.querySelector('input[type=file]') as HTMLInputElement, file);
    expect(await screen.findByRole('heading', { name: 'Japan, March 2027' })).toBeTruthy();
    expect(stored().items).toHaveLength(4);
  });
});

// Guards the public repo: the Firestore rules must never allow listing trips.
describe('firestore.rules', () => {
  it('has no rule that lets anyone list or delete trips', () => {
    const rules = readFileSync('firestore.rules', 'utf8').replace(/\/\/.*$/gm, '');
    const tripLevel = rules.slice(0, rules.indexOf('match /items'));
    expect(tripLevel).not.toMatch(/\blist\b/);
    expect(rules).not.toMatch(/\b(delete|write)\b/);
    expect(rules).not.toMatch(/allow read/);
    expect(rules).not.toMatch(/=\*\*/);
  });
});
