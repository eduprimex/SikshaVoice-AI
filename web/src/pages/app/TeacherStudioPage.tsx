import {
  AlertCircle,
  BookmarkPlus,
  CheckCircle2,
  GraduationCap,
  Share2,
  Sparkles,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Badge, Card } from '../../components/ui/Card';
import { useAuth } from '../../contexts/AuthContext';
import { useNetwork } from '../../contexts/NetworkContext';
import { apiFetch } from '../../lib/api';
import { formatLanguageLabel } from '../../lib/language';
import { speakWithBrowserTts, stopAllSpeechPlayback } from '../../lib/speech';
import type { SupportedLanguage, TeacherResourceRecord } from '../../types';

type Mode = TeacherResourceRecord['resourceType'];

export function TeacherStudioPage() {
  const { user } = useAuth();
  const { isOnline } = useNetwork();

  const [topic, setTopic] = useState('');
  const [subject, setSubject] = useState('Science');
  const [gradeLevel, setGradeLevel] = useState('Class 8');
  const [language, setLanguage] = useState<SupportedLanguage>('hinglish');
  const [mode, setMode] = useState<Mode>('explanation');
  const [additionalNotes, setAdditionalNotes] = useState('');

  const [generatedContent, setGeneratedContent] = useState('');
  const [generatedMeta, setGeneratedMeta] = useState<{ model: string; provider: string } | null>(null);
  const [isShared, setIsShared] = useState(true);

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');

  const [resources, setResources] = useState<TeacherResourceRecord[]>([]);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const loadResources = async () => {
    if (!isOnline) return;
    try {
      const data = await apiFetch<{ resources: TeacherResourceRecord[] }>('/api/teacher/resources');
      setResources(data.resources);
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    void loadResources();
    return () => stopAllSpeechPlayback();
  }, [isOnline]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    setGenerating(true);
    setError('');
    setSaveSuccess('');
    try {
      const res = await apiFetch<{ content: string; model: string; provider: string }>(
        '/api/ai/teacher',
        {
          method: 'POST',
          body: JSON.stringify({
            topic,
            subject,
            gradeLevel,
            language,
            mode,
            additionalNotes: additionalNotes.trim() || undefined,
          }),
        },
      );
      setGeneratedContent(res.content);
      setGeneratedMeta({ model: res.model, provider: res.provider });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate classroom material.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveResource = async () => {
    if (!generatedContent.trim()) return;
    setSaving(true);
    setError('');
    try {
      const created = await apiFetch<{ resource: TeacherResourceRecord }>('/api/teacher/resources', {
        method: 'POST',
        body: JSON.stringify({
          title: `${topic.trim() || subject} (${mode.replace(/_/g, ' ')})`,
          subject,
          gradeLevel,
          language,
          resourceType: mode,
          content: generatedContent,
          isShared,
        }),
      });
      setResources((prev) => [created.resource, ...prev]);
      setSaveSuccess('Resource saved to library!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save resource.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteResource = async (id: string) => {
    try {
      await apiFetch(`/api/teacher/resources/${id}`, { method: 'DELETE' });
      setResources((prev) => prev.filter((r) => r.id !== id));
    } catch {
      // Ignore
    }
  };

  const toggleSpeak = (id: string, content: string, lang: SupportedLanguage) => {
    if (speakingId === id) {
      stopAllSpeechPlayback();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(id);
    speakWithBrowserTts(content, lang, {
      onEnd: () => setSpeakingId(null),
      onError: () => setSpeakingId(null),
    });
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Badge tone="violet">Modular Educator Workspace</Badge>
            <h1 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
              Teacher Studio
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Generate bilingual topic explanations, practice quizzes, and classroom lesson plans, then share them cleanly.
            </p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Generator Form */}
          <Card className="p-5 sm:p-6 lg:col-span-5">
            <form onSubmit={(e) => void handleGenerate(e)} className="space-y-4">
              <div className="flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Prepare Learning Material
                </h2>
              </div>

              <div>
                <label htmlFor="t-mode" className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Material Type
                </label>
                <select
                  id="t-mode"
                  value={mode}
                  onChange={(e) => setMode(e.target.value as Mode)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="explanation">Topic Explanation + Indian Analogy</option>
                  <option value="practice_questions">Practice Questions & Answer Key</option>
                  <option value="lesson_plan">35-Minute Classroom Lesson Plan</option>
                  <option value="summary">One-Page Revision Summary</option>
                </select>
              </div>

              <div>
                <label htmlFor="t-topic" className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Topic
                </label>
                <input
                  id="t-topic"
                  required
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g., Force and Friction / प्रकाश का परावर्तन"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="t-subject" className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Subject
                  </label>
                  <input
                    id="t-subject"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="t-grade" className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Class / Level
                  </label>
                  <input
                    id="t-grade"
                    required
                    value={gradeLevel}
                    onChange={(e) => setGradeLevel(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="t-lang" className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Output Language
                </label>
                <select
                  id="t-lang"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="hinglish">Hinglish (Hindi + English)</option>
                  <option value="hi">Hindi (हिन्दी)</option>
                  <option value="en">Simple English</option>
                </select>
              </div>

              <div>
                <label htmlFor="t-notes" className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Classroom Notes (Optional)
                </label>
                <textarea
                  id="t-notes"
                  rows={2}
                  value={additionalNotes}
                  onChange={(e) => setAdditionalNotes(e.target.value)}
                  placeholder="e.g., Focus on rural everyday examples, oral classroom quiz"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              {error && (
                <div role="alert" className="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <Button type="submit" loading={generating} disabled={!isOnline} className="w-full" variant="secondary">
                <Sparkles className="h-4 w-4" />
                Generate with SikshaVoice AI
              </Button>
            </form>
          </Card>

          {/* Draft & Save Preview */}
          <Card className="p-5 sm:p-6 lg:col-span-7 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Material Editor & Preview
                </h2>
                {generatedMeta && (
                  <Badge tone="slate">{generatedMeta.model}</Badge>
                )}
              </div>

              <textarea
                rows={12}
                value={generatedContent}
                onChange={(e) => setGeneratedContent(e.target.value)}
                placeholder="Generated lesson notes, explanations, or practice questions will appear here. You can also write or edit your own classroom resource directly and save it below."
                aria-label="Teacher material content editor"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={isShared}
                  onChange={(e) => setIsShared(e.target.checked)}
                  className="h-4 w-4 rounded accent-violet-600"
                />
                <Share2 className="h-3.5 w-3.5" />
                Share in Classroom Repository
              </label>

              <div className="flex flex-wrap items-center gap-2">
                {generatedContent.trim() && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => toggleSpeak('draft', generatedContent, language)}
                  >
                    {speakingId === 'draft' ? (
                      <>
                        <Square className="h-3.5 w-3.5 fill-current" />
                        Stop
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-4 w-4" />
                        Read Aloud
                      </>
                    )}
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  loading={saving}
                  disabled={!generatedContent.trim() || !isOnline}
                  onClick={() => void handleSaveResource()}
                >
                  <BookmarkPlus className="h-4 w-4" />
                  Save Resource
                </Button>
              </div>
            </div>

            {saveSuccess && (
              <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                {saveSuccess}
              </p>
            )}
          </Card>
        </div>

        {/* Saved & Shared Classroom Repository */}
        <Card className="p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Classroom Resource Library ({resources.length})
          </h2>

          {resources.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No classroom resources saved yet. Generate or write a topic above and save it to share with learners.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {resources.map((res) => (
                <div
                  key={res.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 p-4 space-y-3 dark:border-slate-800"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="blue">{res.subject}</Badge>
                      <Badge tone="slate">{res.gradeLevel}</Badge>
                      <Badge tone="violet">{formatLanguageLabel(res.language)}</Badge>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{res.title}</h3>
                    <p className="whitespace-pre-wrap line-clamp-5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {res.content}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 dark:border-slate-800">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => toggleSpeak(res.id, res.content, res.language)}
                    >
                      {speakingId === res.id ? 'Stop Audio' : 'Listen'}
                    </Button>

                    {res.userId === user?.id && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteResource(res.id)}
                        aria-label={`Delete resource ${res.title}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
