import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, signInAnonymously, type Auth } from 'firebase/auth';
import { doc, getDoc, getFirestore, setDoc, type Firestore } from 'firebase/firestore';

export interface FirebaseStatus {
  configured: boolean;
  connected: boolean;
  mode: 'FIREBASE_CLOUD' | 'LOCAL_DEMO_MODE';
  userId: string | null;
  note: string;
}

let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let auth: Auth | null = null;

export function isFirebaseConfigured(): boolean {
  return Boolean(
    import.meta.env.VITE_FIREBASE_API_KEY?.trim() &&
      import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim()
  );
}

export async function initializeFirebaseServices(): Promise<FirebaseStatus> {
  if (!isFirebaseConfigured()) {
    return {
      configured: false,
      connected: false,
      mode: 'LOCAL_DEMO_MODE',
      userId: null,
      note: 'Firebase credentials are not configured. Running in transparent Local Demo Mode (browser memory/localStorage). Authentication is simulated for demonstration only.',
    };
  }

  try {
    if (!app) {
      app = initializeApp({
        apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
        authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
        projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
        storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
        messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
        appId: import.meta.env.VITE_FIREBASE_APP_ID,
      });
      db = getFirestore(app);
      auth = getAuth(app);
    }

    let userId = auth?.currentUser?.uid ?? null;
    if (auth && !userId) {
      const cred = await signInAnonymously(auth);
      userId = cred.user.uid;
    }

    if (!db || !userId) {
      throw new Error('Firebase Auth or Firestore initialization did not complete.');
    }

    // A read of a known, non-existent document verifies Firestore access without
    // creating operational data or implying that write permissions are granted.
    await getDoc(doc(db, 'emergencies', '__connection_check__'));

    return {
      configured: true,
      connected: true,
      mode: 'FIREBASE_CLOUD',
      userId,
      note: 'Firebase Auth and Firestore read access verified. Write access is controlled separately by Firestore security rules.',
    };
  } catch (err) {
    return {
      configured: true,
      connected: false,
      mode: 'LOCAL_DEMO_MODE',
      userId: null,
      note: `Firebase unavailable (${err instanceof Error ? err.message : 'connection error'}). Falling back to Local Demo Mode.`,
    };
  }
}

export async function syncSnapshotToFirestore(collectionName: string, docId: string, payload: unknown): Promise<void> {
  if (!db) {
    console.warn('Firestore sync skipped: Firestore is not initialized.');
    return;
  }

  try {
    await setDoc(doc(db, collectionName, docId), {
      ...(payload as Record<string, unknown>),
      syncedAt: new Date().toISOString(),
    });
  } catch (err) {
    // Keep local demo interactions responsive, but never hide a failed cloud write.
    console.warn(`Firestore sync failed for ${collectionName}/${docId}:`, err);
  }
}
