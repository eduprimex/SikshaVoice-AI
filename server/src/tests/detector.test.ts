import assert from 'node:assert/strict';
import test from 'node:test';
import { detectLanguage } from '../services/language/detector.js';

test('detects Hinglish in mixed Hindi-English sentences', () => {
  const r1 = detectLanguage('Mujhe photosynthesis samjhao.', 'auto');
  assert.equal(r1.detected, 'hinglish');
  assert.equal(r1.responseLanguage, 'hinglish');

  const r2 = detectLanguage('Isko aur easy language mein explain karo.', 'auto');
  assert.equal(r2.detected, 'hinglish');
  assert.equal(r2.responseLanguage, 'hinglish');
});

test('detects English and preserves simple English requests', () => {
  const r = detectLanguage('Explain photosynthesis in simple English.', 'hinglish');
  assert.equal(r.detected, 'en');
  assert.equal(r.responseLanguage, 'en');
});

test('detects Devanagari Hindi accurately', () => {
  const r = detectLanguage('प्रकाश संश्लेषण क्या होता है? सरल शब्दों में बताओ।', 'auto');
  assert.equal(r.detected, 'hi');
  assert.equal(r.responseLanguage, 'hi');
  assert.equal(r.bcp47, 'hi-IN');
});

test('respects user preferred language on short ambiguous follow-ups', () => {
  const r = detectLanguage('More examples', 'hi');
  assert.equal(r.responseLanguage, 'hi');
});

test('respects explicit language instruction inside mixed query', () => {
  const r = detectLanguage('Newton law ko Hindi mein samjhao', 'en');
  assert.equal(r.responseLanguage, 'hi');
});
