import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { config } from '../../config/env.js';

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  name: string;
  provider: 'google.com' | 'apple.com';
  exp: number;
}

export class FirebaseAuthError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode = 401, code = 'INVALID_FIREBASE_TOKEN') {
    super(message);
    this.name = 'FirebaseAuthError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

type VerifierFn = (token: string) => Promise<VerifiedFirebaseUser | null>;
let customVerifierForTests: VerifierFn | null = null;

function ensureFirebaseAdminApp() {
  if (!getApps().length) {
    initializeApp({
      projectId: config.firebaseProjectId || 'sikshavoice-ai',
    });
  }
  return getAuth();
}

export async function verifyFirebaseIdToken(token: string): Promise<VerifiedFirebaseUser | null> {
  if (customVerifierForTests) {
    return customVerifierForTests(token);
  }

  try {
    const auth = ensureFirebaseAdminApp();
    const decoded = await auth.verifyIdToken(token);
    const provider = decoded.firebase?.sign_in_provider;

    if (provider !== 'google.com' && provider !== 'apple.com') {
      throw new FirebaseAuthError(
        'Only Sign in with Google and Sign in with Apple are allowed.',
        403,
        'PROVIDER_NOT_ALLOWED',
      );
    }

    const uid = decoded.uid;
    const email = decoded.email || `${uid}@firebase.sikshavoice.local`;
    const name = typeof decoded.name === 'string' && decoded.name.trim()
      ? decoded.name.trim()
      : email.split('@')[0] || 'Learner';

    return {
      uid,
      email,
      name,
      provider,
      exp: decoded.exp || Math.floor(Date.now() / 1000) + 3600,
    };
  } catch (err) {
    if (err instanceof FirebaseAuthError) {
      throw err;
    }
    return null;
  }
}

export function setFirebaseVerifierForTests(fn: VerifierFn | null): void {
  customVerifierForTests = fn;
}
