import {
  AlertCircle,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Loader2,
  Mic,
  MicOff,
  Plus,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useNetwork } from '../../contexts/NetworkContext';
import { ApiClientError, apiFetch } from '../../lib/api';
import { formatLanguageLabel, LANGUAGE_OPTIONS, QUICK_VOICE_PROMPTS } from '../../lib/language';
import { cacheSavedLearning, getCachedSavedLearning } from '../../lib/offlineCache';
import {
  createBrowserRecognizer,
  getSpeechSupportInfo,
  mapSpeechErrorToMessage,
  MicrophoneMonitor,
  playBase64Audio,
  speakWithBrowserTts,
  stopAllSpeechPlayback,
} from '../../lib/speech';
import type {
  AskResponse,
  AssistantMode,
  LanguagePreference,
  SavedLearningRecord,
  SupportedLanguage,
} from '../../types';
import { Badge, Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { WaveformVisualizer } from '../ui/WaveformVisualizer';

export interface AssistantTurn {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  language: SupportedLanguage;
  provider?: string | null;
  model?: string | null;
  usedFallback?: boolean;
  fallbackReason?: string;
  createdAt: string;
  saved?: boolean;
}

interface VoiceAssistantCoreProps {
  initialConversationId?: string | null;
  initialPrompt?: string;
  guestMode?: boolean;
}

export function VoiceAssistantCore({
  initialConversationId = null,
  initialPrompt = '',
  guestMode = false,
}: VoiceAssistantCoreProps) {
  const { user } = useAuth();
  const { isOnline, health } = useNetwork();
  const support = useMemo(() => getSpeechSupportInfo(), []);

  const [conversationId, setConversationId] = useState<string | null>(initialConversationId);
  const [messages, setMessages] = useState<AssistantTurn[]>([]);
  const [loadingConversation, setLoadingConversation] = useState(Boolean(initialConversationId));

  const [preferredLanguage, setPreferredLanguage] = useState<LanguagePreference>(
    user?.preferredLanguage || 'auto',
  );
  const [assistantMode, setAssistantMode] = useState<AssistantMode>('tutor');
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [useNeuralTts, setUseNeuralTts] = useState(true);
  const [captureMode, setCaptureMode] = useState<'browser' | 'gemini'>(() =>
    support.hasSpeechRecognition ? 'browser' : 'gemini',
  );

  const [inputText, setInputText] = useState(initialPrompt);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [voiceState, setVoiceState] = useState<
    'idle' | 'listening' | 'transcribing' | 'thinking' | 'speaking'
  >('idle');
  const [micLevels, setMicLevels] = useState<number[]>([]);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [preservedQuestion, setPreservedQuestion] = useState<string>('');
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [micPermissionState, setMicPermissionState] = useState<'prompt' | 'granted' | 'denied'>('prompt');

  const monitorRef = useRef<MicrophoneMonitor | null>(null);
  const recognizerRef = useRef<ReturnType<typeof createBrowserRecognizer>>(null);
  const transcriptAccRef = useRef<string>('');
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (user?.preferredLanguage && !initialConversationId) {
      setPreferredLanguage(user.preferredLanguage);
    }
  }, [user?.preferredLanguage, initialConversationId]);

  // Load existing conversation if opened from History or Dashboard
  useEffect(() => {
    if (!initialConversationId || guestMode || !user) {
      setLoadingConversation(false);
      return;
    }

    let cancelled = false;
    setLoadingConversation(true);
    apiFetch<{
      conversation: { id: string; language: LanguagePreference };
      messages: Array<{
        id: string;
        role: 'user' | 'assistant' | 'system';
        content: string;
        language: SupportedLanguage;
        modelUsed?: string | null;
        providerUsed?: string | null;
        createdAt: string;
      }>;
    }>(`/api/conversations/${initialConversationId}`)
      .then((data) => {
        if (cancelled) return;
        setConversationId(data.conversation.id);
        setPreferredLanguage(data.conversation.language);
        setMessages(
          data.messages
            .filter((m): m is typeof m & { role: 'user' | 'assistant' } => m.role !== 'system')
            .map((m) => ({
              id: m.id,
              role: m.role,
              content: m.content,
              language: m.language,
              model: m.modelUsed,
              provider: m.providerUsed,
              createdAt: m.createdAt,
            })),
        );
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : 'Unable to load conversation.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingConversation(false);
      });

    return () => {
      cancelled = true;
    };
  }, [initialConversationId, guestMode, user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, voiceState]);

  useEffect(() => {
    return () => {
      monitorRef.current?.cleanup();
      recognizerRef.current?.abort();
      stopAllSpeechPlayback();
    };
  }, []);

  const handleStopSpeaking = useCallback(() => {
    stopAllSpeechPlayback();
    setSpeakingMessageId(null);
    setVoiceState((prev) => (prev === 'speaking' ? 'idle' : prev));
  }, []);

  const speakResponse = useCallback(
    async (text: string, lang: SupportedLanguage, messageId: string) => {
      handleStopSpeaking();
      setSpeakingMessageId(messageId);
      setVoiceState('speaking');

      if (useNeuralTts && isOnline && health?.ai.primaryConfigured) {
        try {
          const tts = await apiFetch<{ audioBase64: string; mimeType: string }>('/api/ai/tts', {
            method: 'POST',
            body: JSON.stringify({ text, language: lang }),
          });
          playBase64Audio(tts.audioBase64, tts.mimeType, {
            onEnd: () => {
              setSpeakingMessageId(null);
              setVoiceState((prev) => (prev === 'speaking' ? 'idle' : prev));
            },
            onError: () => {
              // Fallback transparently to browser TTS if audio element fails
              speakWithBrowserTts(text, lang, {
                onEnd: () => {
                  setSpeakingMessageId(null);
                  setVoiceState((prev) => (prev === 'speaking' ? 'idle' : prev));
                },
                onError: () => {
                  setSpeakingMessageId(null);
                  setVoiceState((prev) => (prev === 'speaking' ? 'idle' : prev));
                },
              });
            },
          });
          return;
        } catch {
          // Fallback to browser SpeechSynthesis cleanly
        }
      }

      const started = speakWithBrowserTts(text, lang, {
        onEnd: () => {
          setSpeakingMessageId(null);
          setVoiceState((prev) => (prev === 'speaking' ? 'idle' : prev));
        },
        onError: () => {
          setSpeakingMessageId(null);
          setVoiceState((prev) => (prev === 'speaking' ? 'idle' : prev));
        },
      });
      if (!started) {
        setSpeakingMessageId(null);
        setVoiceState('idle');
      }
    },
    [handleStopSpeaking, useNeuralTts, isOnline, health?.ai.primaryConfigured],
  );

  const submitQuestion = useCallback(
    async (
      rawQuestion: string,
      source: 'voice' | 'text' = 'text',
      overrideMode?: AssistantMode,
    ) => {
      const question = rawQuestion.trim();
      if (!question) {
        setErrorMsg('Please speak clearly or type your question first.');
        return;
      }

      if (!isOnline) {
        setPreservedQuestion(question);
        setErrorMsg(
          'You are currently offline. Live AI explanations require an internet connection — your question is saved in the input box so you can send it once connected.',
        );
        return;
      }

      handleStopSpeaking();
      setErrorMsg('');
      setPreservedQuestion('');
      setInputText('');
      setInterimTranscript('');

      const tempUserId = `user-${Date.now()}`;
      const optimisticLang: SupportedLanguage =
        preferredLanguage === 'auto' ? 'hinglish' : preferredLanguage;

      setMessages((prev) => [
        ...prev,
        {
          id: tempUserId,
          role: 'user',
          content: question,
          language: optimisticLang,
          createdAt: new Date().toISOString(),
        },
      ]);
      setVoiceState('thinking');

      try {
        const guestHistory =
          guestMode || !user
            ? messages.slice(-8).map((m) => ({ role: m.role, content: m.content }))
            : undefined;

        const data = await apiFetch<AskResponse>('/api/ai/ask', {
          method: 'POST',
          body: JSON.stringify({
            question,
            conversationId: !guestMode && conversationId ? conversationId : undefined,
            preferredLanguage,
            inputSource: source,
            mode: overrideMode || assistantMode,
            persist: !guestMode,
            guestHistory,
          }),
        });

        if (data.conversationId && !guestMode) {
          setConversationId(data.conversationId);
        }

        const assistantId = data.assistantMessageId || `assistant-${Date.now()}`;
        setMessages((prev) => [
          ...prev.map((m) =>
            m.id === tempUserId ? { ...m, language: data.detectedLanguage } : m,
          ),
          {
            id: assistantId,
            role: 'assistant',
            content: data.answer,
            language: data.responseLanguage,
            provider: data.provider,
            model: data.model,
            usedFallback: data.usedFallback,
            fallbackReason: data.fallbackReason,
            createdAt: new Date().toISOString(),
          },
        ]);

        if (autoSpeak) {
          await speakResponse(data.answer, data.responseLanguage, assistantId);
        } else {
          setVoiceState('idle');
        }
      } catch (err) {
        setVoiceState('idle');
        setPreservedQuestion(question);
        setInputText(question);
        if (err instanceof ApiClientError) {
          setErrorMsg(err.message);
        } else {
          setErrorMsg('Unable to generate an answer right now. Your question is preserved below.');
        }
      }
    },
    [
      isOnline,
      handleStopSpeaking,
      preferredLanguage,
      guestMode,
      user,
      messages,
      conversationId,
      assistantMode,
      autoSpeak,
      speakResponse,
    ],
  );

  const stopListening = useCallback(async () => {
    const mode = captureMode;
    if (recognizerRef.current) {
      try {
        recognizerRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      recognizerRef.current = null;
    }

    const recorded = await monitorRef.current?.stopAndGetRecording();
    monitorRef.current = null;
    setMicLevels([]);

    if (mode === 'gemini' || (!support.hasSpeechRecognition && recorded)) {
      if (!recorded) {
        setVoiceState('idle');
        setErrorMsg('No clear audio was captured. Please try speaking again or type your question.');
        return;
      }
      setVoiceState('transcribing');
      try {
        const res = await apiFetch<{ transcript: string; detectedLanguage: SupportedLanguage }>(
          '/api/ai/transcribe',
          {
            method: 'POST',
            body: JSON.stringify({
              audioBase64: recorded.base64,
              mimeType: recorded.mimeType,
              languageHint: preferredLanguage,
            }),
          },
        );
        setInputText(res.transcript);
        await submitQuestion(res.transcript, 'voice');
      } catch (err) {
        setVoiceState('idle');
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Audio transcription failed. You can switch to Browser Voice or type your question.',
        );
      }
      return;
    }

    const finalText = (transcriptAccRef.current || interimTranscript).trim();
    transcriptAccRef.current = '';
    setInterimTranscript('');

    if (finalText) {
      setInputText(finalText);
      await submitQuestion(finalText, 'voice');
    } else {
      setVoiceState('idle');
      setErrorMsg('We did not catch any words. Please press the mic, speak clearly, and tap again when done.');
    }
  }, [captureMode, support.hasSpeechRecognition, preferredLanguage, interimTranscript, submitQuestion]);

  const startListening = useCallback(async () => {
    handleStopSpeaking();
    setErrorMsg('');
    transcriptAccRef.current = '';
    setInterimTranscript('');

    if (!support.hasMicrophoneApi) {
      setErrorMsg(
        'Microphone recording is not supported in this browser context (HTTPS or localhost is required). You can type your question below.',
      );
      return;
    }

    const useGeminiAudio = captureMode === 'gemini' || !support.hasSpeechRecognition;
    if (useGeminiAudio && !isOnline) {
      setErrorMsg('Audio transcription via Gemini requires an internet connection.');
      return;
    }

    const monitor = new MicrophoneMonitor();
    monitorRef.current = monitor;

    try {
      await monitor.start((bars) => setMicLevels(bars), { recordAudio: useGeminiAudio });
      setMicPermissionState('granted');
      setVoiceState('listening');
    } catch (err) {
      monitor.cleanup();
      monitorRef.current = null;
      const errName = err instanceof Error ? err.name : 'NotAllowedError';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setMicPermissionState('denied');
      }
      setErrorMsg(mapSpeechErrorToMessage(errName));
      setVoiceState('idle');
      return;
    }

    if (!useGeminiAudio) {
      const recognizer = createBrowserRecognizer(preferredLanguage);
      if (!recognizer) {
        monitor.cleanup();
        setErrorMsg('Browser speech recognition is unavailable. Switch to Gemini Audio or type below.');
        setVoiceState('idle');
        return;
      }

      recognizerRef.current = recognizer;
      recognizer.onresult = (event) => {
        let finalStr = '';
        let interimStr = '';
        for (let i = 0; i < event.results.length; i++) {
          const res = event.results[i];
          const text = res[0]?.transcript || '';
          if (res.isFinal) {
            finalStr += `${text} `;
          } else {
            interimStr += `${text} `;
          }
        }
        if (finalStr.trim()) {
          transcriptAccRef.current = finalStr.trim();
        }
        const combined = `${finalStr} ${interimStr}`.trim();
        setInterimTranscript(combined);
        setInputText(combined);
      };

      recognizer.onerror = (event) => {
        if (event.error === 'no-speech') return;
        const msg = mapSpeechErrorToMessage(event.error);
        if (msg) setErrorMsg(msg);
      };

      recognizer.onend = () => {
        // Keep microphone clean if browser ends recognition after long silence
        if (recognizerRef.current === recognizer) {
          recognizerRef.current = null;
        }
      };

      try {
        recognizer.start();
      } catch {
        monitor.cleanup();
        setVoiceState('idle');
        setErrorMsg('Could not start voice recognition. Please try again or type below.');
      }
    }
  }, [handleStopSpeaking, support, captureMode, isOnline, preferredLanguage]);

  const handleMicButtonClick = () => {
    if (voiceState === 'listening') {
      void stopListening();
    } else if (voiceState === 'speaking') {
      handleStopSpeaking();
    } else if (voiceState === 'idle') {
      void startListening();
    }
  };

  const handleSaveExplanation = async (msg: AssistantTurn, index: number) => {
    if (!user || guestMode) return;
    const prevUserMsg = [...messages.slice(0, index)].reverse().find((m) => m.role === 'user');
    const title = prevUserMsg?.content.slice(0, 80) || 'Saved Explanation';

    try {
      const res = await apiFetch<{ item: SavedLearningRecord }>('/api/saved', {
        method: 'POST',
        body: JSON.stringify({
          title,
          content: msg.content,
          language: msg.language,
          topic: 'Voice Session',
        }),
      });
      const existingCache = getCachedSavedLearning();
      cacheSavedLearning([res.item, ...existingCache]);
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, saved: true } : m)));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save note right now.');
    }
  };

  const startNewConversation = () => {
    handleStopSpeaking();
    setConversationId(null);
    setMessages([]);
    setErrorMsg('');
    setInputText('');
  };

  const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');

  return (
    <div className="space-y-5">
      {/* Top Controls Bar */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="voice-lang-select" className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Language
            </label>
            <select
              id="voice-lang-select"
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value as LanguagePreference)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label} ({opt.nativeLabel})
                </option>
              ))}
            </select>

            <select
              aria-label="Speech recognition engine"
              value={captureMode}
              onChange={(e) => setCaptureMode(e.target.value as 'browser' | 'gemini')}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <option value="browser" disabled={!support.hasSpeechRecognition}>
                {support.hasSpeechRecognition ? 'Live Browser STT' : 'Browser STT Unsupported'}
              </option>
              <option value="gemini">Gemini Audio Transcribe (3.5)</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoSpeak((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                autoSpeak
                  ? 'border-blue-500/40 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                  : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
              }`}
            >
              {autoSpeak ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              Auto-Speak: {autoSpeak ? 'On' : 'Off'}
            </button>

            <button
              type="button"
              onClick={() => setUseNeuralTts((v) => !v)}
              title="Use Gemini 3.8 Flash-Lite Neural TTS when online"
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                useNeuralTts
                  ? 'border-violet-500/40 bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300'
                  : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {useNeuralTts ? 'Gemini Voice' : 'Device Voice'}
            </button>

            {messages.length > 0 && (
              <Button variant="outline" size="sm" onClick={startNewConversation}>
                <Plus className="h-4 w-4" />
                New Topic
              </Button>
            )}
          </div>
        </div>

        {/* AI Service Readiness Disclosure */}
        {health && !health.ai.primaryConfigured && !health.ai.fallbackConfigured && (
          <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-300/70 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950 dark:border-amber-700/50 dark:bg-amber-950/50 dark:text-amber-200">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <div>
              <strong>AI API key needed for live Gemini answers:</strong> Voice capture, transcription UI, and speech playback are ready, and your backend is running. Add <code className="font-mono font-semibold">GEMINI_API_KEY</code> in <code className="font-mono">.env</code> to activate live <code className="font-mono">{health.ai.primaryModel}</code> responses.
            </div>
          </div>
        )}
      </Card>

      {/* Main Voice Hero Stage */}
      <Card className="relative overflow-hidden border-blue-200/80 bg-gradient-to-b from-white via-slate-50/70 to-blue-50/40 p-6 sm:p-8 dark:border-blue-900/50 dark:from-[#0B1530] dark:via-[#081026] dark:to-[#0F1B3D]">
        <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
          <div className="flex items-center gap-2">
            <Badge tone={voiceState === 'listening' ? 'emerald' : voiceState === 'speaking' ? 'violet' : 'blue'}>
              {voiceState === 'idle' && 'Tap Microphone to Speak'}
              {voiceState === 'listening' && 'Listening — Speak Naturally'}
              {voiceState === 'transcribing' && 'Transcribing Speech...'}
              {voiceState === 'thinking' && 'Thinking with SikshaVoice AI...'}
              {voiceState === 'speaking' && 'Speaking Explanation Aloud'}
            </Badge>
            {health?.ai.primaryConfigured && (
              <Badge tone="slate">{health.ai.primaryModel}</Badge>
            )}
          </div>

          {/* Large Animated Microphone Button */}
          <div className="relative mt-6 flex items-center justify-center">
            {voiceState === 'listening' && (
              <span
                aria-hidden="true"
                className="animate-mic-pulse absolute h-32 w-32 rounded-full bg-blue-500/35"
              />
            )}
            <button
              type="button"
              onClick={handleMicButtonClick}
              disabled={voiceState === 'thinking' || voiceState === 'transcribing'}
              aria-label={
                voiceState === 'listening'
                  ? 'Stop listening and send question'
                  : voiceState === 'speaking'
                    ? 'Stop voice playback'
                    : 'Start speaking your question'
              }
              className={`relative z-10 flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-full text-white shadow-xl transition-all duration-200 focus-visible:ring-4 focus-visible:ring-blue-400 disabled:opacity-60 ${
                voiceState === 'listening'
                  ? 'bg-gradient-to-br from-rose-500 to-rose-600 shadow-rose-500/35 scale-105'
                  : voiceState === 'speaking'
                    ? 'bg-gradient-to-br from-violet-600 to-indigo-700 shadow-violet-600/35'
                    : 'bg-gradient-to-br from-blue-600 via-blue-700 to-violet-600 shadow-blue-600/35 hover:scale-105'
              }`}
            >
              {voiceState === 'thinking' || voiceState === 'transcribing' ? (
                <Loader2 className="h-10 w-10 animate-spin" />
              ) : voiceState === 'listening' ? (
                <Square className="h-9 w-9 fill-current" />
              ) : voiceState === 'speaking' ? (
                <VolumeX className="h-10 w-10" />
              ) : micPermissionState === 'denied' ? (
                <MicOff className="h-10 w-10" />
              ) : (
                <Mic className="h-10 w-10" />
              )}
            </button>
          </div>

          <div className="mt-5 w-full max-w-md">
            <WaveformVisualizer
              active={voiceState === 'listening'}
              speaking={voiceState === 'speaking'}
              levels={voiceState === 'listening' ? micLevels : undefined}
            />
          </div>

          {interimTranscript && (
            <p
              aria-live="polite"
              className="mt-3 rounded-xl border border-blue-200 bg-white/85 px-4 py-2 text-sm font-medium text-slate-800 dark:border-blue-800/60 dark:bg-slate-900/80 dark:text-slate-100"
            >
              “{interimTranscript}”
            </p>
          )}

          {/* Voice Playback Controls */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {voiceState === 'speaking' && (
              <Button variant="danger" size="sm" onClick={handleStopSpeaking}>
                <Square className="h-3.5 w-3.5 fill-current" />
                Stop Speaking
              </Button>
            )}
            {lastAssistant && voiceState !== 'speaking' && (
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  void speakResponse(lastAssistant.content, lastAssistant.language, lastAssistant.id)
                }
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Repeat Last Answer
              </Button>
            )}
          </div>

          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            Mic activates only when you press the button — never recorded in the background.
          </p>
        </div>
      </Card>

      {/* Error / Retry Banner */}
      {errorMsg && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900 sm:flex-row sm:items-center sm:justify-between dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-200"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
            <span>{errorMsg}</span>
          </div>
          {preservedQuestion && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => void submitQuestion(preservedQuestion, 'text')}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retry Question
            </Button>
          )}
        </div>
      )}

      {/* Conversation History Stream */}
      <Card className="p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Learning Conversation
          </h2>
          {guestMode && (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Preview mode ·{' '}
              <Link to="/dashboard" className="font-semibold text-blue-600 underline dark:text-blue-400">
                Get Started
              </Link>{' '}
              in your workspace to save history &amp; offline notes
            </span>
          )}
        </div>

        <div className="mt-4 space-y-4 min-h-[180px] max-h-[460px] overflow-y-auto pr-1">
          {loadingConversation ? (
            <div className="flex items-center justify-center py-12 text-sm text-slate-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading conversation...
            </div>
          ) : messages.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center dark:border-slate-800">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Ask anything by voice or tap a sample question below
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Speak in Hindi, English, or mix both naturally in Hinglish.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {QUICK_VOICE_PROMPTS.map((item) => (
                  <button
                    key={item.prompt}
                    type="button"
                    onClick={() => void submitQuestion(item.prompt, 'text')}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-medium text-slate-700 hover:border-blue-400 hover:bg-blue-50/70 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-600"
                  >
                    <span className="block text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400">
                      {item.label}
                    </span>
                    {item.prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[92%] sm:max-w-[82%] rounded-2xl px-4 py-3.5 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'border border-slate-200 bg-slate-50 text-slate-900 dark:border-slate-800 dark:bg-[#0D1A3B] dark:text-slate-100'
                  }`}
                >
                  <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[11px] opacity-85">
                    <span className="font-bold">
                      {msg.role === 'user' ? user?.name || 'You' : 'SikshaVoice Teacher'}
                    </span>
                    <span className="rounded-md bg-black/10 px-1.5 py-0.5 font-semibold dark:bg-white/10">
                      {formatLanguageLabel(msg.language)}
                    </span>
                    {msg.role === 'assistant' && msg.model && (
                      <span className="rounded-md bg-black/10 px-1.5 py-0.5 dark:bg-white/10">
                        {msg.model}
                        {msg.usedFallback ? ' (Fallback)' : ''}
                      </span>
                    )}
                  </div>

                  <p className="whitespace-pre-wrap">{msg.content}</p>

                  {msg.usedFallback && msg.fallbackReason && (
                    <p className="mt-2 rounded-lg bg-amber-500/15 px-2.5 py-1 text-xs text-amber-800 dark:text-amber-200">
                      Primary AI unavailable ({msg.fallbackReason}). Answered via secondary fallback model.
                    </p>
                  )}

                  {msg.role === 'assistant' && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-200/70 pt-2.5 dark:border-slate-700/70">
                      {speakingMessageId === msg.id ? (
                        <button
                          type="button"
                          onClick={handleStopSpeaking}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          <Square className="h-3 w-3 fill-current" />
                          Stop Audio
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void speakResponse(msg.content, msg.language, msg.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 border border-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          Listen / Repeat
                        </button>
                      )}

                      {user && !guestMode && (
                        <button
                          type="button"
                          disabled={msg.saved}
                          onClick={() => void handleSaveExplanation(msg, idx)}
                          className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 border border-slate-200 hover:bg-slate-100 disabled:text-emerald-600 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700 dark:disabled:text-emerald-400"
                        >
                          {msg.saved ? (
                            <>
                              <BookmarkCheck className="h-3.5 w-3.5" />
                              Saved Offline
                            </>
                          ) : (
                            <>
                              <Bookmark className="h-3.5 w-3.5" />
                              Save Offline
                            </>
                          )}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          void submitQuestion('Isko aur easy language mein explain karo.', 'text', 'simplify')
                        }
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100/70 dark:text-blue-300 dark:hover:bg-blue-950/70"
                      >
                        Simplify More
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Learning Mode Selector + Alternative Text Input */}
        <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'tutor', label: 'Personal Tutor' },
                { id: 'simplify', label: 'Simple Mode' },
                { id: 'example', label: 'With Examples' },
                { id: 'practice', label: 'Practice Qs' },
                { id: 'homework', label: 'Homework Help' },
                { id: 'summarize', label: 'Revision Summary' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setAssistantMode(m.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  assistantMode === m.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitQuestion(inputText, 'text');
            }}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Or type your question in Hindi, English, or Hinglish..."
              aria-label="Type your educational question"
              className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <Button
              type="submit"
              disabled={!inputText.trim() || voiceState === 'thinking'}
              loading={voiceState === 'thinking'}
              size="md"
            >
              <Send className="h-4 w-4" />
              Ask Teacher
            </Button>
          </form>

          {messages.length > 0 && (
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              Follow-up naturally: tap the mic again or type “Isko aur easy samjhao” / “Give 2 practice questions”.
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
