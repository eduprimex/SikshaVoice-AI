import { Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { LANGUAGE_OPTIONS } from '../../lib/language';
import type { InteractionMode, LanguagePreference } from '../../types';
import { Button } from '../ui/Button';

const LEARNING_LEVELS = [
  'Class 1–5 (Primary)',
  'Class 6–8 (Middle School)',
  'Class 9–10 (Secondary)',
  'Class 11–12 (Senior Secondary)',
  'College / Undergraduate',
  'Competitive Exams / Skill Learning',
  'Adult / Self-Paced Learner',
];

const BOARDS = ['NCERT / CBSE', 'ICSE', 'State Board (Hindi/Regional)', 'Open School (NIOS)', 'Not Applicable'];

const INTERESTS = [
  'Science',
  'Mathematics',
  'English & Grammar',
  'Social Studies',
  'Computer & Coding',
  'General Knowledge',
];

export function OnboardingModal() {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [preferredLanguage, setPreferredLanguage] = useState<LanguagePreference>(
    user?.preferredLanguage || 'hinglish',
  );
  const [learningLevel, setLearningLevel] = useState(user?.learningLevel || '');
  const [educationBoard, setEducationBoard] = useState(user?.educationBoard || '');
  const [learningInterests, setLearningInterests] = useState<string[]>(user?.learningInterests || []);
  const [preferredMode, setPreferredMode] = useState<InteractionMode>(user?.preferredMode || 'voice');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!user || user.onboardingCompleted) {
    return null;
  }

  const toggleInterest = (topic: string) => {
    setLearningInterests((prev) =>
      prev.includes(topic) ? prev.filter((item) => item !== topic) : [...prev, topic],
    );
  };

  const handleSave = async (skipOptional = false) => {
    setSaving(true);
    setError('');
    try {
      await updateProfile({
        name: name.trim() || user.name || 'Learner',
        preferredLanguage,
        learningLevel: skipOptional ? '' : learningLevel,
        educationBoard: skipOptional ? '' : educationBoard,
        learningInterests: skipOptional ? [] : learningInterests,
        preferredMode,
        onboardingCompleted: true,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save preferences.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8 dark:border-slate-800 dark:bg-[#0B1530]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              <Sparkles className="h-3.5 w-3.5" />
              Welcome to SikshaVoice AI
            </span>
            <h2 id="onboarding-title" className="mt-3 text-2xl font-extrabold text-slate-900 dark:text-white">
              Personalize your voice teacher
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Tell us how you prefer to learn. Optional fields can be skipped anytime.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave(true)}
            className="rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            Skip optional
          </button>
        </div>

        <div className="mt-6 space-y-5">
          <div>
            <label htmlFor="onboard-name" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
              Your Name
            </label>
            <input
              id="onboard-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Ananya / रोहित"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">Preferred Language</p>
            <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPreferredLanguage(opt.id)}
                  className={`rounded-xl border p-3 text-left transition-all ${
                    preferredLanguage === opt.id
                      ? 'border-blue-600 bg-blue-50 text-blue-900 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-100'
                      : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'
                  }`}
                >
                  <p className="text-sm font-bold">{opt.label}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{opt.nativeLabel}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="onboard-level" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                Class or Learning Level <span className="font-normal text-slate-400">(Optional)</span>
              </label>
              <select
                id="onboard-level"
                value={learningLevel}
                onChange={(e) => setLearningLevel(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="">Select class or level</option>
                {LEARNING_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="onboard-board" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                Education Board <span className="font-normal text-slate-400">(Optional)</span>
              </label>
              <select
                id="onboard-board"
                value={educationBoard}
                onChange={(e) => setEducationBoard(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="">Select board if applicable</option>
                {BOARDS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Learning Interests <span className="font-normal text-slate-400">(Optional)</span>
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {INTERESTS.map((topic) => {
                const active = learningInterests.includes(topic);
                return (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => toggleInterest(topic)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {topic}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">Preferred Interaction Mode</p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {[
                { id: 'voice' as const, label: 'Voice First' },
                { id: 'both' as const, label: 'Voice + Text' },
                { id: 'text' as const, label: 'Text First' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPreferredMode(m.id)}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-semibold ${
                    preferredMode === m.id
                      ? 'border-blue-600 bg-blue-50 text-blue-800 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-200'
                      : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-rose-50 px-4 py-2.5 text-sm text-rose-700 dark:bg-rose-950/60 dark:text-rose-200">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <Button variant="outline" disabled={saving} onClick={() => void handleSave(true)}>
              Skip & Start Learning
            </Button>
            <Button loading={saving} onClick={() => void handleSave(false)}>
              Save & Open Dashboard
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
