import { Bookmark, Square, Trash2, Volume2, WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Badge, Card } from '../../components/ui/Card';
import { useNetwork } from '../../contexts/NetworkContext';
import { apiFetch } from '../../lib/api';
import { formatLanguageLabel } from '../../lib/language';
import { cacheSavedLearning, getCachedSavedLearning } from '../../lib/offlineCache';
import { speakWithBrowserTts, stopAllSpeechPlayback } from '../../lib/speech';
import type { SavedLearningRecord } from '../../types';

export function SavedPage() {
  const { isOnline } = useNetwork();
  const [items, setItems] = useState<SavedLearningRecord[]>(() => getCachedSavedLearning());
  const [loading, setLoading] = useState(true);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!isOnline) {
      setItems(getCachedSavedLearning());
      setLoading(false);
      return;
    }

    apiFetch<{ items: SavedLearningRecord[] }>('/api/saved')
      .then((res) => {
        if (cancelled) return;
        setItems(res.items);
        cacheSavedLearning(res.items);
      })
      .catch(() => {
        if (!cancelled) setItems(getCachedSavedLearning());
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      stopAllSpeechPlayback();
    };
  }, [isOnline]);

  const handlePlay = (item: SavedLearningRecord) => {
    if (speakingId === item.id) {
      stopAllSpeechPlayback();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(item.id);
    speakWithBrowserTts(item.content, item.language, {
      onEnd: () => setSpeakingId(null),
      onError: () => setSpeakingId(null),
    });
  };

  const handleDelete = async (id: string) => {
    try {
      await apiFetch(`/api/saved/${id}`, { method: 'DELETE' });
      const next = items.filter((i) => i.id !== id);
      setItems(next);
      cacheSavedLearning(next);
    } catch {
      // Ignore
    }
  };

  return (
    <AppShell>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                Saved Explanations
              </h1>
              <Badge tone="emerald">Offline Available</Badge>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              All explanations you bookmark here are cached on your device for offline revision and voice playback.
            </p>
          </div>
          {!isOnline && (
            <Badge tone="amber">
              <WifiOff className="h-3.5 w-3.5" />
              Viewing Cached Offline Notes
            </Badge>
          )}
        </div>

        {loading ? (
          <Card className="p-8 text-center text-sm text-slate-500">Loading saved explanations...</Card>
        ) : items.length === 0 ? (
          <Card className="p-10 text-center space-y-3">
            <Bookmark className="mx-auto h-10 w-10 text-slate-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">No saved explanations yet</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Tap “Save Offline” on any teacher answer in the Voice Assistant to keep it for offline study.
            </p>
            <Link to="/assistant" className="inline-block">
              <Button>Open Voice Assistant</Button>
            </Link>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {items.map((item) => (
              <Card key={item.id} className="flex flex-col justify-between p-5 space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="blue">{formatLanguageLabel(item.language)}</Badge>
                    <span className="text-xs text-slate-400">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">{item.title}</h2>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    {item.content}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                  <Button
                    size="sm"
                    variant={speakingId === item.id ? 'danger' : 'outline'}
                    onClick={() => handlePlay(item)}
                  >
                    {speakingId === item.id ? (
                      <>
                        <Square className="h-3.5 w-3.5 fill-current" />
                        Stop Audio
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-4 w-4" />
                        Listen Offline
                      </>
                    )}
                  </Button>

                  {isOnline && (
                    <button
                      type="button"
                      onClick={() => void handleDelete(item.id)}
                      aria-label={`Delete saved note ${item.title}`}
                      className="rounded-xl p-2 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
