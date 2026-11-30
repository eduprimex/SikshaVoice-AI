import { CheckCircle2, Download, Save, ShieldAlert, Smartphone, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Badge, Card } from '../../components/ui/Card';
import { useAuth } from '../../contexts/AuthContext';
import { useNetwork } from '../../contexts/NetworkContext';
import { apiFetch, getApiBaseUrl, setApiBaseUrlOverride } from '../../lib/api';
import { LANGUAGE_OPTIONS } from '../../lib/language';
import { cacheConversations } from '../../lib/offlineCache';
import type { AccountRole, InteractionMode, LanguagePreference } from '../../types';

export function ProfileSettingsPage() {
  const { user, authProvider, updateProfile } = useAuth();
  const { health, isOnline, openInstallModal, refreshHealth } = useNetwork();

  const [name, setName] = useState(user?.name || '');
  const [preferredLanguage, setPreferredLanguage] = useState<LanguagePreference>(
    user?.preferredLanguage || 'hinglish',
  );
  const [learningLevel, setLearningLevel] = useState(user?.learningLevel || '');
  const [educationBoard, setEducationBoard] = useState(user?.educationBoard || '');
  const [preferredMode, setPreferredMode] = useState<InteractionMode>(user?.preferredMode || 'voice');
  const [accountRole, setAccountRole] = useState<AccountRole>(user?.accountRole || 'student');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');
  const [wipedMsg, setWipedMsg] = useState('');
  const [serverUrlInput, setServerUrlInput] = useState(() => getApiBaseUrl());
  const [serverUrlSaved, setServerUrlSaved] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    setError('');
    try {
      await updateProfile({
        name,
        preferredLanguage,
        learningLevel,
        educationBoard,
        preferredMode,
        accountRole,
      });
      setSavedMsg('Profile preferences updated successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteHistory = async () => {
    try {
      const res = await apiFetch<{ deletedCount: number }>('/api/conversations', { method: 'DELETE' });
      cacheConversations([]);
      setWipedMsg(`Deleted ${res.deletedCount} conversation(s) from your account.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete conversation history.');
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Profile & Privacy Settings
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Update your language, class level, role, and conversation privacy preferences.
          </p>
        </div>

        <Card className="p-6">
          <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="prof-name" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Full Name
                </label>
                <input
                  id="prof-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label htmlFor="prof-email" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Email (Account ID)
                </label>
                <input
                  id="prof-email"
                  disabled
                  value={user?.email || ''}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-950"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="prof-lang" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Preferred Language
                </label>
                <select
                  id="prof-lang"
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value as LanguagePreference)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label} ({opt.nativeLabel})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="prof-mode" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Interaction Mode
                </label>
                <select
                  id="prof-mode"
                  value={preferredMode}
                  onChange={(e) => setPreferredMode(e.target.value as InteractionMode)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="voice">Voice First</option>
                  <option value="both">Voice + Text</option>
                  <option value="text">Text First</option>
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="prof-level" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Class / Level
                </label>
                <input
                  id="prof-level"
                  value={learningLevel}
                  onChange={(e) => setLearningLevel(e.target.value)}
                  placeholder="e.g., Class 10"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label htmlFor="prof-board" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Education Board
                </label>
                <input
                  id="prof-board"
                  value={educationBoard}
                  onChange={(e) => setEducationBoard(e.target.value)}
                  placeholder="e.g., CBSE / State Board"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label htmlFor="prof-role" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Role
                </label>
                <select
                  id="prof-role"
                  value={accountRole}
                  onChange={(e) => setAccountRole(e.target.value as AccountRole)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="student">Student</option>
                  <option value="teacher">Teacher</option>
                </select>
              </div>
            </div>

            {savedMsg && (
              <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                {savedMsg}
              </p>
            )}
            {error && (
              <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">
                {error}
              </p>
            )}

            <Button type="submit" loading={saving} disabled={!isOnline}>
              <Save className="h-4 w-4" />
              Save Settings
            </Button>
          </form>
        </Card>

        {/* System Status & Privacy Controls */}
        <div className="grid gap-5 md:grid-cols-2">
          <Card className="p-5 space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">System & AI Readiness</h2>
            {health ? (
              <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <div className="flex items-center justify-between">
                  <span>Authentication</span>
                  <Badge tone="emerald">
                    Firebase ({authProvider === 'apple.com' ? 'Apple' : 'Google'})
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span>Database Driver</span>
                  <Badge tone="blue">{health.storageDriver}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span>Primary Model</span>
                  <Badge tone={health.ai.primaryConfigured ? 'emerald' : 'amber'}>
                    {health.ai.primaryModel} ({health.ai.primaryConfigured ? 'Active' : 'Needs API Key'})
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span>Fallback Adapter</span>
                  <Badge tone={health.ai.fallbackConfigured ? 'emerald' : 'slate'}>
                    {health.ai.fallbackConfigured ? health.ai.fallbackModel : 'Not Configured'}
                  </Badge>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">Connect to check live server diagnostics.</p>
            )}
          </Card>

          <Card className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-rose-500" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Privacy Controls</h2>
            </div>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Your microphone is never active in the background. You may erase all stored voice/text conversation transcripts anytime.
            </p>
            {wipedMsg && (
              <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{wipedMsg}</p>
            )}
            <Button variant="outline" size="sm" disabled={!isOnline} onClick={() => void handleDeleteHistory()}>
              <Trash2 className="h-4 w-4 text-rose-500" />
              Delete All Conversation History
            </Button>
          </Card>
        </div>

        <Card className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400">
                <Smartphone className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Android App (.apk) &amp; Backend Endpoint</h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Download the Android installer or point an APK build to your deployed Vercel server URL.
                </p>
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={openInstallModal}>
              <Download className="h-4 w-4" />
              Download Android App (.apk)
            </Button>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="url"
              value={serverUrlInput}
              onChange={(e) => setServerUrlInput(e.target.value)}
              placeholder="Same-origin web default (or https://your-app.vercel.app)"
              aria-label="Custom backend server URL"
              className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setApiBaseUrlOverride(serverUrlInput || null);
                setServerUrlSaved(
                  serverUrlInput ? 'Custom backend URL saved for this device.' : 'Reset to default same-origin server.',
                );
                void refreshHealth();
              }}
            >
              Save URL
            </Button>
          </div>
          {serverUrlSaved && (
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{serverUrlSaved}</p>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
