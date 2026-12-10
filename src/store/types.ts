import type { Item, Trip, TripData } from '../types';

export interface TripStore {
  readonly mode: 'local' | 'shared';
  /** Calls onChange with the full current state now and whenever anyone changes it. */
  subscribe(onChange: (data: TripData) => void, onError: (e: Error) => void): () => void;
  saveTrip(trip: Trip): Promise<void>;
  saveItem(item: Item): Promise<void>;
}
