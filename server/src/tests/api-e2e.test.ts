import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { createApp } from '../app.js';
import { FirebaseAuthError, setFirebaseVerifierForTests } from '../services/auth/firebaseVerifier.js';
import { resetStoreForTests } from '../services/storage/index.js';
import { SqliteStore } from '../services/storage/sqliteStore.js';

let server: http.Server;
let baseUrl = '';

test.before(async () => {
  const store = new SqliteStore(':memory:');
  await store.init();
  resetStoreForTests(store);

  setFirebaseVerifierForTests(async (token: string) => {
    if (token === 'google-valid-token') {
      return {
        uid: 'firebase-uid-google-1',
        email: 'aarav.google@example.in',
        name: 'Aarav Sharma',
        provider: 'google.com',
        exp: Math.floor(Date.now() / 1000) + 3600,
      };
    }
    if (token === 'apple-valid-token') {
      return {
        uid: 'firebase-uid-apple-1',
        email: 'priya.apple@example.in',
        name: 'Priya Verma',
        provider: 'apple.com',
        exp: Math.floor(Date.now() / 1000) + 3600,
      };
    }
    if (token === 'password-disallowed-token') {
      throw new FirebaseAuthError(
        'Only Sign in with Google and Sign in with Apple are allowed.',
        403,
        'PROVIDER_NOT_ALLOWED',
      );
    }
    return null;
  });

  const app = createApp();
  server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  assert.ok(addr && typeof addr !== 'string');
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

test.after(async () => {
  setFirebaseVerifierForTests(null);
  if (server) {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

async function api(path: string, init?: RequestInit) {
  const res = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });
  const body = await res.json();
  return { status: res.status, body };
}

test('enforces Firebase Google & Apple only auth, onboarding, dashboard, saved, teacher & contact flows', async () => {
  // 1. Health check
  const health = await api('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.body.status, 'ok');

  // 2. Legacy password routes are disabled (410 Gone)
  const legacyLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'a@b.com', password: 'password123' }),
  });
  assert.equal(legacyLogin.status, 410);

  const legacyReg = await api('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name: 'A', email: 'a@b.com', password: 'password123' }),
  });
  assert.equal(legacyReg.status, 410);

  // 3. Disallowed Firebase provider rejected with 403
  const disallowed = await api('/api/auth/me', {
    headers: { Authorization: 'Bearer password-disallowed-token' },
  });
  assert.equal(disallowed.status, 403);

  // 4. Sign in with Google session creation
  const googleHeader = { Authorization: 'Bearer google-valid-token' };
  const sessionRes = await api('/api/auth/firebase/session', {
    method: 'POST',
    headers: googleHeader,
    body: JSON.stringify({ accountRole: 'student' }),
  });
  assert.equal(sessionRes.status, 200);
  assert.equal(sessionRes.body.provider, 'google.com');
  assert.equal(sessionRes.body.user.email, 'aarav.google@example.in');
  assert.equal(sessionRes.body.user.onboardingCompleted, false);

  // 5. Empty dashboard stats on brand new account
  const emptyDash = await api('/api/dashboard', { headers: googleHeader });
  assert.equal(emptyDash.status, 200);
  assert.equal(emptyDash.body.stats.conversationsCount, 0);
  assert.equal(emptyDash.body.stats.savedCount, 0);

  // 6. Complete onboarding
  const onboard = await api('/api/auth/profile', {
    method: 'PATCH',
    headers: googleHeader,
    body: JSON.stringify({
      preferredLanguage: 'hinglish',
      learningLevel: 'Class 10',
      educationBoard: 'CBSE',
      learningInterests: ['Science', 'Mathematics'],
      preferredMode: 'voice',
      onboardingCompleted: true,
    }),
  });
  assert.equal(onboard.status, 200);
  assert.equal(onboard.body.user.onboardingCompleted, true);

  // 7. Save explanation, create/delete conversation, teacher resource, contact
  const saved = await api('/api/saved', {
    method: 'POST',
    headers: googleHeader,
    body: JSON.stringify({
      title: 'Photosynthesis Notes',
      content: 'Plants sunlight, water aur CO2 se food banate hain.',
      language: 'hinglish',
      topic: 'Biology',
    }),
  });
  assert.equal(saved.status, 201);

  const conv = await api('/api/conversations', {
    method: 'POST',
    headers: googleHeader,
    body: JSON.stringify({ title: 'Science Doubt', language: 'hinglish' }),
  });
  assert.equal(conv.status, 201);

  const delConv = await api(`/api/conversations/${conv.body.conversation.id}`, {
    method: 'DELETE',
    headers: googleHeader,
  });
  assert.equal(delConv.status, 200);

  // 8. Sign in with Apple teacher session
  const appleHeader = { Authorization: 'Bearer apple-valid-token' };
  const appleSession = await api('/api/auth/firebase/session', {
    method: 'POST',
    headers: appleHeader,
    body: JSON.stringify({ accountRole: 'teacher' }),
  });
  assert.equal(appleSession.status, 200);
  assert.equal(appleSession.body.provider, 'apple.com');
  assert.equal(appleSession.body.user.accountRole, 'teacher');

  const tr = await api('/api/teacher/resources', {
    method: 'POST',
    headers: appleHeader,
    body: JSON.stringify({
      title: 'Class 8 Friction Worksheet',
      subject: 'Science',
      gradeLevel: 'Class 8',
      language: 'hi',
      resourceType: 'practice_questions',
      content: '1. घर्षण बल क्या है? 2. दो उदाहरण लिखिए।',
      isShared: true,
    }),
  });
  assert.equal(tr.status, 201);

  const contact = await api('/api/contact', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Priya Verma',
      email: 'priya.school@example.in',
      role: 'teacher',
      subject: 'Pilot in Government School',
      message: 'We would like to test SikshaVoice AI with 40 Hindi-medium students.',
    }),
  });
  assert.equal(contact.status, 201);

  // 9. Logout revokes raw Firebase token
  const logout = await api('/api/auth/logout', {
    method: 'POST',
    headers: googleHeader,
  });
  assert.equal(logout.status, 200);

  const afterLogout = await api('/api/auth/me', { headers: googleHeader });
  assert.equal(afterLogout.status, 401);
});
