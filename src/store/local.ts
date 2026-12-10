import type { Item, Trip, TripData } from '../types';
import { mergeItems } from '../model';
import type { TripStore } from './types';

const PREFIX = 'tripplanner:v1:';

/** Saves to this browser only. Used when no shared backend is configured. */
export class LocalStore implements TripStore {
  readonly mode = 'local' as const;
  private listeners = new Set<(d: TripData) => void>();

  constructor(
    private key: string,
    private storage: Storage = window.localStorage,
  ) {}

  private read(): TripData {
    try {
      const raw = this.storage.getItem(PREFIX + this.key);
      if (raw) return JSON.parse(raw) as TripData;
    } catch {
      // Corrupt storage should not brick the app; start empty instead.
    }
    return { trip: null, items: [] };
  }

  private write(d: TripData) {
    this.storage.setItem(PREFIX + this.key, JSON.stringify(d));
    for (const l of this.listeners) l(d);
  }

  subscribe(onChange: (d: TripData) => void): () => void {
    this.listeners.add(onChange);
    onChange(this.read());
    // Keeps two open tabs in step.
    const onStorage = (e: StorageEvent) => {
      if (e.key === PREFIX + this.key) onChange(this.read());
    };
    window.addEventListener('storage', onStorage);
    return () => {
      this.listeners.delete(onChange);
      window.removeEventListener('storage', onStorage);
    };
  }

  async saveTrip(trip: Trip): Promise<void> {
    const d = this.read();
    this.write({ ...d, trip });
  }

  async saveItem(item: Item): Promise<void> {
    const d = this.read();
    this.write({ ...d, items: mergeItems(d.items, [item]) });
  }
}
