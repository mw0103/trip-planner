import { initializeApp, type FirebaseApp } from 'firebase/app';
import { collection, doc, getFirestore, onSnapshot, setDoc, type Firestore } from 'firebase/firestore';
import type { Item, Trip, TripData } from '../types';
import { isValidItem, normalizeItem } from '../model';
import type { TripStore } from './types';

export interface FirebaseConfig {
  apiKey: string;
  projectId: string;
  appId?: string;
}

let app: FirebaseApp | null = null;

/**
 * Layout: trips/{tripKey} holds the trip, trips/{tripKey}/items/{id} holds suggestions.
 * The security rules forbid listing trips/, so the random key in the share link is the access control.
 */
export class FirestoreStore implements TripStore {
  readonly mode = 'shared' as const;
  private db: Firestore;

  constructor(
    config: FirebaseConfig,
    private key: string,
  ) {
    app ??= initializeApp({ apiKey: config.apiKey, projectId: config.projectId, appId: config.appId });
    this.db = getFirestore(app);
  }

  subscribe(onChange: (d: TripData) => void, onError: (e: Error) => void): () => void {
    const state: TripData = { trip: null, items: [] };
    let tripLoaded = false;
    let itemsLoaded = false;
    // Hold the first emit until both listeners report, so the UI never flashes "no trip yet".
    const emit = () => {
      if (tripLoaded && itemsLoaded) onChange({ trip: state.trip, items: state.items });
    };
    const unTrip = onSnapshot(
      doc(this.db, 'trips', this.key),
      (snap) => {
        state.trip = snap.exists() ? (snap.data() as Trip) : null;
        tripLoaded = true;
        emit();
      },
      onError,
    );
    const unItems = onSnapshot(
      collection(this.db, 'trips', this.key, 'items'),
      (snap) => {
        state.items = snap.docs.map((d) => d.data()).filter(isValidItem).map(normalizeItem);
        itemsLoaded = true;
        emit();
      },
      onError,
    );
    return () => {
      unTrip();
      unItems();
    };
  }

  async saveTrip(trip: Trip): Promise<void> {
    await setDoc(doc(this.db, 'trips', this.key), stripUndefined(trip));
  }

  async saveItem(item: Item): Promise<void> {
    await setDoc(doc(this.db, 'trips', this.key, 'items', item.id), stripUndefined(item));
  }
}

// Firestore rejects undefined field values.
function stripUndefined<T extends object>(o: T): T {
  return JSON.parse(JSON.stringify(o)) as T;
}
