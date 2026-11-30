import {
  ArrowRight,
  Bookmark,
  Clock,
  GraduationCap,
  MessageSquare,
  Mic,
  Settings,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Badge, Card } from '../../components/ui/Card';
import { useAuth } from '../../contexts/AuthContext';
import { useNetwork } from '../../contexts/NetworkContext';
import { apiFetch } from '../../lib/api';
import { formatLanguageLabel, LANGUAGE_OPTIONS } from '../../lib/language';
import {
  cacheConversations,
  cacheSavedLearning,
  getCachedConversations,
  getCachedSavedLearning,
} from '../../lib/offlineCache';
import type { DashboardResponse, LanguagePreference, RecommendedTopic } from '../../types';

function pickTopicPrompt(topic: RecommendedTopic, pref: LanguagePreference): string {
  if (pref === 'hi') return topic.promptHi;
  if (pref === 'en') return topic.promptEn;
  return topic.promptHinglish;
}

export function DashboardPage() {
  const { user, updateProfile } = useAuth();
  const { isOnline } = useNetwork();
  const navigate = useNavigate();

  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingLang, setSavingLang] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!isOnline) {
      const cachedConvs = getCachedConversations();
      const cachedSaved = getCachedSavedLearning();
      setDashboard({
        stats: {
          conversationsCount: cachedConvs.length,
          savedCount: cachedSaved.length,
          questionsAskedCount: 0,
          todayActivityCount: 0,
        },
        recentConversations: cachedConvs.slice(0, 5),
        savedExplanations: cachedSaved.slice(0, 4),
        recentActivity: [],
        recommended: {
          levelLabel: user?.learningLevel || 'Offline Cache',
          items: [],
        },
      });
      setLoading(false);
      return;
    }

    apiFetch<DashboardResponse>('/api/dashboard')
      .then((data) => {
        if (cancelled) return;
        setDashboard(data);
        cacheConversations(data.recentConversations);
        cacheSavedLearning(data.savedExplanations);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOnline, user?.learningLevel]);

  const handleLanguageChange = async (lang: LanguagePreference) => {
    setSavingLang(true);
    try {
      await updateProfile({ preferredLanguage: lang });
    } catch {
      // Ignore if offline
    } finally {
      setSavingLang(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Welcome Hero + Start Speaking CTA */}
        <Card className="overflow-hidden border-blue-200/80 bg-gradient-to-br from-[#060D1F] via-[#0E1D42] to-[#1D1B54] p-6 sm:p-8 text-white dark:border-blue-900/60">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="blue" className="border-white/20 bg-white/10 text-blue-200">
                  {user?.learningLevel || 'Personalized Tutor Ready'}
                </Badge>
                {user?.educationBoard && (
                  <Badge tone="violet" className="border-white/20 bg-white/10 text-violet-200">
                    {user.educationBoard}
                  </Badge>
                )}
              </div>
              <h1 className="text-2xl font-extrabold sm:text-3xl">
                Namaste, {user?.name || 'Learner'}! Ready to learn?
              </h1>
              <p className="max-w-xl text-sm text-slate-300">
                Tap <strong>Start Speaking</strong> to ask doubts in Hindi, English, or Hinglish. Your personal voice tutor remembers your context and lets you save notes offline.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link to="/assistant">
                  <Button size="lg" className="bg-blue-500 hover:bg-blue-400 text-white shadow-lg shadow-blue-500/30">
                    <Mic className="h-5 w-5" />
                    Start Speaking
                  </Button>
                </Link>
                {user?.accountRole === 'teacher' && (
                  <Link to="/teacher-studio">
                    <Button variant="secondary" size="lg">
                      <GraduationCap className="h-5 w-5" />
                      Open Teacher Studio
                    </Button>
                  </Link>
                )}
                <Link to="/profile">
                  <Button variant="outline" size="md" className="border-white/20 bg-white/10 text-white hover:bg-white/20">
                    <Settings className="h-4 w-4" />
                    Profile Settings
                  </Button>
                </Link>
              </div>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md lg:w-72">
              <label htmlFor="dash-lang" className="block text-xs font-bold uppercase tracking-wider text-blue-200">
                Active Voice Language
              </label>
              <select
                id="dash-lang"
                disabled={savingLang || !isOnline}
                value={user?.preferredLanguage || 'hinglish'}
                onChange={(e) => void handleLanguageChange(e.target.value as LanguagePreference)}
                className="mt-2 w-full rounded-xl border border-white/20 bg-slate-950/70 px-3 py-2.5 text-sm font-semibold text-white"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label} ({opt.nativeLabel})
                  </option>
                ))}
              </select>
              <p className="mt-2 text-xs text-slate-300">
                All explanations adapt to this preference unless you speak in another language.
              </p>
            </div>
          </div>
        </Card>

        {/* Genuine Learning Stats (Zero Fabricated Metrics) */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            { label: 'Conversations', value: dashboard?.stats.conversationsCount ?? 0 },
            { label: 'Questions Asked', value: dashboard?.stats.questionsAskedCount ?? 0 },
            { label: 'Activity Today', value: dashboard?.stats.todayActivityCount ?? 0 },
            { label: 'Saved Offline', value: dashboard?.stats.savedCount ?? 0 },
          ].map((stat) => (
            <Card key={stat.label} className="p-4 sm:p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {stat.label}
              </p>
              <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
                {loading ? '—' : stat.value}
              </p>
            </Card>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Recent Conversations */}
          <Card className="p-5 sm:p-6 lg:col-span-7">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Recent Conversations</h2>
              </div>
              <Link to="/history" className="text-xs font-bold text-blue-600 hover:underline dark:text-blue-400">
                View All History →
              </Link>
            </div>

            {loading ? (
              <p className="py-8 text-center text-sm text-slate-500">Loading your sessions...</p>
            ) : !dashboard?.recentConversations.length ? (
              <div className="mt-4 rounded-2xl border border-dashed border-slate-200 p-6 text-center dark:border-slate-800">
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  No conversations recorded yet
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Your real voice and text sessions will appear here after your first question.
                </p>
                <Link to="/assistant" className="mt-4 inline-block">
                  <Button size="sm">Ask First Question</Button>
                </Link>
              </div>
            ) : (
              <div className="mt-4 space-y-2.5">
                {dashboard.recentConversations.map((conv) => (
                  <Link
                    key={conv.id}
                    to={`/assistant?conversation=${conv.id}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 p-3.5 hover:border-blue-400 hover:bg-blue-50/40 dark:border-slate-800 dark:hover:border-blue-700 dark:hover:bg-blue-950/30"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                        {conv.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {formatLanguageLabel(conv.language)} · {conv.messageCount ?? 0} messages
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </Link>
                ))}
              </div>
            )}
          </Card>

          {/* Daily Activity & Saved Explanations */}
          <div className="space-y-6 lg:col-span-5">
            <Card className="p-5 sm:p-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Bookmark className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">Saved Explanations</h2>
                </div>
                <Link to="/saved" className="text-xs font-bold text-blue-600 hover:underline dark:text-blue-400">
                  Open Offline Library →
                </Link>
              </div>

              {!dashboard?.savedExplanations.length ? (
                <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                  Save any helpful explanation during a session to revise it offline anytime.
                </p>
              ) : (
                <ul className="mt-4 space-y-2.5">
                  {dashboard.savedExplanations.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-xl border border-slate-200/80 p-3 dark:border-slate-800"
                    >
                      <p className="truncate text-sm font-bold text-slate-900 dark:text-white">{item.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                        {item.content}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className="p-5 sm:p-6">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                <Clock className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Daily Learning Activity</h2>
              </div>

              {!dashboard?.recentActivity.length ? (
                <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                  No learning events logged yet today. Start a voice session to begin tracking your real study history.
                </p>
              ) : (
                <ul className="mt-4 space-y-2.5 text-xs">
                  {dashboard.recentActivity.slice(0, 6).map((act) => (
                    <li
                      key={act.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-900"
                    >
                      <span className="truncate font-semibold text-slate-800 dark:text-slate-200">
                        {act.activityType.replace(/_/g, ' ')}
                        {typeof act.activityData.topic === 'string' ? `: ${act.activityData.topic}` : ''}
                      </span>
                      <span className="shrink-0 text-slate-400">
                        {new Date(act.createdAt).toLocaleDateString()}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>

        {/* Recommended Topics */}
        <Card className="p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Recommended Topics to Explore ({dashboard?.recommended.levelLabel || 'All Levels'})
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Click any topic to launch the voice assistant in your preferred language.
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {(dashboard?.recommended.items || []).map((item) => {
              const prompt = pickTopicPrompt(item, user?.preferredLanguage || 'hinglish');
              return (
                <button
                  key={item.topic}
                  type="button"
                  onClick={() => navigate(`/assistant?prompt=${encodeURIComponent(prompt)}`)}
                  className="rounded-xl border border-slate-200 p-4 text-left transition-all hover:border-blue-500 hover:bg-blue-50/50 dark:border-slate-800 dark:hover:border-blue-600 dark:hover:bg-blue-950/30"
                >
                  <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                    {item.subject}
                  </span>
                  <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">{item.topic}</p>
                  <p className="mt-2 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">“{prompt}”</p>
                </button>
              );
            })}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
