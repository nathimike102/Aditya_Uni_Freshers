import { initializeApp } from 'firebase/app';
import {
  getAuth,
  setPersistence,
  browserLocalPersistence,
  connectAuthEmulator,
} from 'firebase/auth';
import { getDatabase, connectDatabaseEmulator } from 'firebase/database';

const env = import.meta.env;
const useEmulators = env.VITE_USE_EMULATORS === 'true';

const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || (useEmulators ? 'demo-key' : undefined),
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL:
    env.VITE_FIREBASE_DATABASE_URL ||
    (useEmulators ? 'http://127.0.0.1:9000?ns=demo-semsout-default-rtdb' : undefined),
  projectId: env.VITE_FIREBASE_PROJECT_ID || (useEmulators ? 'demo-semsout' : undefined),
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
  measurementId: env.VITE_FIREBASE_MEASUREMENT_ID,
};

export const isConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.databaseURL);

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const database = getDatabase(app);

if (useEmulators) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectDatabaseEmulator(database, '127.0.0.1', 9000);
}

export const authReady = setPersistence(auth, browserLocalPersistence).catch(() => null);

// Analytics is optional and loaded lazily so it never blocks the first paint.
if (!useEmulators && firebaseConfig.measurementId && typeof window !== 'undefined') {
  import('firebase/analytics')
    .then(({ getAnalytics, isSupported }) => isSupported().then((ok) => ok && getAnalytics(app)))
    .catch(() => {});
}

export default app;
