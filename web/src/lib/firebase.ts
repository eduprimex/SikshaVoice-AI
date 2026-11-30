import { getAnalytics, isSupported, type Analytics } from 'firebase/analytics';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, OAuthProvider } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyBMTnWZ_RhDZs3Qd6w0__61yDnjpSUMZsk',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'sikshavoice-ai.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'sikshavoice-ai',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'sikshavoice-ai.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '409490964217',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:409490964217:web:70682a62e9474796ea6c28',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-4K3RCKPWL6',
};

export const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(firebaseApp);

let analyticsPromise: Promise<Analytics | null> | null = null;
export function initFirebaseAnalytics(): Promise<Analytics | null> {
  if (!analyticsPromise) {
    analyticsPromise = isSupported()
      .then((ok) => (ok ? getAnalytics(firebaseApp) : null))
      .catch(() => null);
  }
  return analyticsPromise;
}

if (typeof window !== 'undefined') {
  void initFirebaseAnalytics();
}

export function createGoogleProvider(): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  provider.addScope('profile');
  provider.addScope('email');
  provider.setCustomParameters({ prompt: 'select_account' });
  return provider;
}

export function createAppleProvider(): OAuthProvider {
  const provider = new OAuthProvider('apple.com');
  provider.addScope('email');
  provider.addScope('name');
  return provider;
}
