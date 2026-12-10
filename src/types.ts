export const CATEGORIES = ['food', 'sight', 'shrine', 'onsen', 'shopping', 'nightlife', 'activity', 'other'] as const;
export type Category = (typeof CATEGORIES)[number];

export const STATUSES = ['idea', 'planned', 'booked', 'done', 'skipped'] as const;
export type Status = (typeof STATUSES)[number];

/** Dates are plain YYYY-MM-DD strings: the trip happens in one time zone, so no Date objects are stored. */
export interface Trip {
  name: string;
  start: string;
  end: string;
  /** Where you are each day, e.g. "Kyoto" or "Kyoto → Osaka" on a travel day. */
  days: Record<string, string>;
  travelers: string[];
  updatedAt: number;
}

export interface Item {
  id: string;
  title: string;
  category: Category;
  city: string;
  notes: string;
  link: string;
  suggestedBy: string;
  /** null = still just an idea, not placed on a day. */
  date: string | null;
  time: string | null;
  durationMin: number | null;
  status: Status;
  interested: string[];
  createdAt: number;
  updatedAt: number;
  /** Soft delete so a removal syncs to everyone instead of being resurrected by a stale copy. */
  deleted?: boolean;
}

export interface TripData {
  trip: Trip | null;
  items: Item[];
}
