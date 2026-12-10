import type { TripStore } from './types';
import { LocalStore } from './local';
import type { FirebaseConfig } from './firestore';

export function firebaseConfig(): FirebaseConfig | null {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY as string | undefined;
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined;
  const appId = import.meta.env.VITE_FIREBASE_APP_ID as string | undefined;
  return apiKey && projectId ? { apiKey, projectId, appId } : null;
}

export const LOCAL_KEY = 'local';

/** The Firebase SDK is loaded only when a backend is configured, so local mode stays small. */
export async function openStore(tripKey: string): Promise<TripStore> {
  const cfg = firebaseConfig();
  if (!cfg) return new LocalStore(LOCAL_KEY);
  const { FirestoreStore } = await import('./firestore');
  return new FirestoreStore(cfg, tripKey);
}

export type { TripStore };
