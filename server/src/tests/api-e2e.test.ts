import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { createApp } from '../app.js';
import { resetStoreForTests } from '../services/storage/index.js';
import { SqliteStore } from '../services/storage/sqliteStore.js';

let server: http.Server;
let baseUrl = '';

test.before(async () => {
  const store = new SqliteStore(':memory:');
  await store.init();
  resetStoreForTests(store);

  const app = createApp();
  server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  assert.ok(addr && typeof addr !== 'string');
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

test.after(async () => {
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

test('provides login-free workspace access, isolation, dashboard, saved, teacher & contact flows', async () => {
  // 1. Health check
  const health = await api('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.body.status, 'ok');

  // 2. Login & registration endpoints are disabled (410 Gone)
  for (const disabledEndpoint of ['/api/auth/login', '/api/auth/register', '/api/auth/firebase/session', '/api/auth/logout']) {
    const res = await api(disabledEndpoint, {
      method: 'POST',
      body: JSON.stringify({}),
    });
    assert.equal(res.status, 410);
  }

  // 3. Direct workspace profile auto-created without authentication
  const studentHeader = { 'X-Workspace-Id': 'ws_student_alpha_123' };
  const meRes = await api('/api/auth/me', { headers: studentHeader });
  assert.equal(meRes.status, 200);
  assert.equal(meRes.body.user.id, 'guest_ws_student_alpha_123');
  assert.equal(meRes.body.user.onboardingCompleted, true);

  // 4. Empty dashboard stats on brand new workspace
  const emptyDash = await api('/api/dashboard', { headers: studentHeader });
  assert.equal(emptyDash.status, 200);
  assert.equal(emptyDash.body.stats.conversationsCount, 0);
  assert.equal(emptyDash.body.stats.savedCount, 0);

  // 5. Update workspace profile directly without login
  const updatedProfile = await api('/api/auth/profile', {
    method: 'PATCH',
    headers: studentHeader,
    body: JSON.stringify({
      name: 'Aarav Sharma',
      preferredLanguage: 'hinglish',
      learningLevel: 'Class 10',
      educationBoard: 'CBSE',
      learningInterests: ['Science', 'Mathematics'],
      preferredMode: 'voice',
    }),
  });
  assert.equal(updatedProfile.status, 200);
  assert.equal(updatedProfile.body.user.name, 'Aarav Sharma');
  assert.equal(updatedProfile.body.user.learningLevel, 'Class 10');

  // 6. Save explanation, create/delete conversation
  const saved = await api('/api/saved', {
    method: 'POST',
    headers: studentHeader,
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
    headers: studentHeader,
    body: JSON.stringify({ title: 'Science Doubt', language: 'hinglish' }),
  });
  assert.equal(conv.status, 201);

  const delConv = await api(`/api/conversations/${conv.body.conversation.id}`, {
    method: 'DELETE',
    headers: studentHeader,
  });
  assert.equal(delConv.status, 200);

  // 7. Separate workspace is isolated and starts clean
  const teacherHeader = { 'X-Workspace-Id': 'ws_teacher_beta_456' };
  const teacherDash = await api('/api/dashboard', { headers: teacherHeader });
  assert.equal(teacherDash.status, 200);
  assert.equal(teacherDash.body.stats.savedCount, 0);
  assert.equal(teacherDash.body.stats.conversationsCount, 0);

  const tr = await api('/api/teacher/resources', {
    method: 'POST',
    headers: teacherHeader,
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
});
