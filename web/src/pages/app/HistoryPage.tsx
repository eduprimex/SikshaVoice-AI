import { ArrowRight, History, MessageSquare, Search, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { Button } from '../../components/ui/Button';
import { Badge, Card } from '../../components/ui/Card';
import { useNetwork } from '../../contexts/NetworkContext';
import { apiFetch } from '../../lib/api';
import { formatLanguageLabel } from '../../lib/language';
import { cacheConversations, getCachedConversations } from '../../lib/offlineCache';
import type { ConversationRecord } from '../../types';

export function HistoryPage() {
  const { isOnline } = useNetwork();
  const [conversations, setConversations] = useState<ConversationRecord[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const load = async () => {
    if (!isOnline) {
      setConversations(getCachedConversations());
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await apiFetch<{ conversations: ConversationRecord[] }>('/api/conversations');
      setConversations(data.conversations);
      cacheConversations(data.conversations);
    } catch {
      setConversations(getCachedConversations());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [isOnline]);

  const handleDelete = async (id: string) => {
    try {
      await apiFetch(`/api/conversations/${id}`, { method: 'DELETE' });
      const next = conversations.filter((c) => c.id !== id);
      setConversations(next);
      cacheConversations(next);
    } catch {
      // Ignore
    }
  };

  const handleClearAll = async () => {
    try {
      await apiFetch('/api/conversations', { method: 'DELETE' });
      setConversations([]);
      cacheConversations([]);
      setConfirmClearAll(false);
    } catch {
      // Ignore
    }
  };

  const filtered = conversations.filter((c) =>
    c.title.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <AppShell>
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              Learning History
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Resume any past study conversation or manage your privacy controls.
            </p>
          </div>
          {conversations.length > 0 && isOnline && (
            <div>
              {confirmClearAll ? (
                <div className="flex items-center gap-2">
                  <Button variant="danger" size="sm" onClick={() => void handleClearAll()}>
                    Confirm Delete All
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setConfirmClearAll(false)}>
                    Cancel
                  </Button>
                </div>
              ) : (
                <Button variant="outline" size="sm" onClick={() => setConfirmClearAll(true)}>
                  <Trash2 className="h-4 w-4 text-rose-500" />
                  Clear All History
                </Button>
              )}
            </div>
          )}
        </div>

        <Card className="p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search past topics..."
              aria-label="Search past conversations"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </Card>

        {loading ? (
          <Card className="p-8 text-center text-sm text-slate-500">Loading history...</Card>
        ) : filtered.length === 0 ? (
          <Card className="p-10 text-center space-y-3">
            <History className="mx-auto h-10 w-10 text-slate-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">No conversations found</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Start a voice session in the AI Assistant to build your learning history.
            </p>
            <Link to="/assistant" className="inline-block">
              <Button>Open Voice Assistant</Button>
            </Link>
          </Card>
        ) : (
          <div className="space-y-3">
            {filtered.map((conv) => (
              <Card key={conv.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    <h2 className="truncate text-base font-bold text-slate-900 dark:text-white">
                      {conv.title}
                    </h2>
                    <Badge tone="blue">{formatLanguageLabel(conv.language)}</Badge>
                  </div>
                  {conv.lastMessagePreview && (
                    <p className="line-clamp-1 text-xs text-slate-600 dark:text-slate-400">
                      {conv.lastMessagePreview}
                    </p>
                  )}
                  <p className="text-[11px] text-slate-400">
                    Updated {new Date(conv.updatedAt).toLocaleString()} · {conv.messageCount ?? 0} messages
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Link to={`/assistant?conversation=${conv.id}`}>
                    <Button size="sm" variant="outline">
                      Resume
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                  {isOnline && (
                    <button
                      type="button"
                      onClick={() => void handleDelete(conv.id)}
                      aria-label={`Delete conversation ${conv.title}`}
                      className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:border-rose-300 hover:text-rose-600 dark:border-slate-700 dark:text-slate-400"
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
