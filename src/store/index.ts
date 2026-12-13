import type { TripStore } from './types';
import { LocalStore } from './local';
import type { FirebaseConfig } from './firestore';

/**
 * The published site's Firebase web config. It is public by design (it ships in the
 * built JS either way); firestore.rules is what protects the data. Repository
 * variables or VITE_FIREBASE_* env vars override it. Dev and test runs stay local
 * unless those env vars are set.
 */
const PUBLISHED: FirebaseConfig = {
  apiKey: 'AIzaSyDsVp6R-YnQ8XogamL6n-JrDN8LJSFTKtE',
  projectId: 'trip-planner-dd9e3',
  appId: '1:5738599772:web:290665a16e80cafae89d99',
};

export function firebaseConfig(): FirebaseConfig | null {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY as string | undefined;
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined;
  const appId = import.meta.env.VITE_FIREBASE_APP_ID as string | undefined;
  if (apiKey && projectId) return { apiKey, projectId, appId: appId || undefined };
  return import.meta.env.PROD ? PUBLISHED : null;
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
