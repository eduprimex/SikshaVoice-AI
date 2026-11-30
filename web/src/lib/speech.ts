import type { LanguagePreference, SupportedLanguage } from '../types';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
  message?: string;
}

interface SpeechRecognitionLike extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  }
}

export interface SpeechSupportInfo {
  hasSpeechRecognition: boolean;
  hasMediaRecorder: boolean;
  hasSpeechSynthesis: boolean;
  hasMicrophoneApi: boolean;
}

export function getSpeechSupportInfo(): SpeechSupportInfo {
  const hasWindow = typeof window !== 'undefined';
  return {
    hasSpeechRecognition: Boolean(
      hasWindow && (window.SpeechRecognition || window.webkitSpeechRecognition),
    ),
    hasMediaRecorder: Boolean(hasWindow && typeof MediaRecorder !== 'undefined'),
    hasSpeechSynthesis: Boolean(hasWindow && 'speechSynthesis' in window),
    hasMicrophoneApi: Boolean(
      typeof navigator !== 'undefined' && navigator.mediaDevices && navigator.mediaDevices.getUserMedia,
    ),
  };
}

export function getRecognitionLocale(pref: LanguagePreference): string {
  switch (pref) {
    case 'hi':
      return 'hi-IN';
    case 'hinglish':
      // en-IN recognizes Indian English + common Romanized Hindi words cleanly on Android Chrome;
      // server-side Gemini 3.5 Transcribe handles pure mixed-code audio when recorder mode is used.
      return 'en-IN';
    case 'en':
      return 'en-IN';
    case 'auto':
    default:
      return 'en-IN';
  }
}

export function mapSpeechErrorToMessage(code: string): string {
  switch (code) {
    case 'not-allowed':
    case 'permission-denied':
    case 'NotAllowedError':
      return 'Microphone permission was denied. Please allow mic access in your browser or Android settings, or type your question below.';
    case 'no-speech':
      return 'We did not hear speech clearly. Please speak closer to the mic or check background noise.';
    case 'audio-capture':
    case 'NotFoundError':
      return 'No working microphone was detected on this device. You can type your question anytime.';
    case 'network':
      return 'Speech recognition requires an active internet connection on this browser. Check your network or type below.';
    case 'aborted':
      return '';
    default:
      return 'Voice capture could not complete. You can try again or type your question below.';
  }
}

function encodeWav16kFromAudioBuffer(buffer: AudioBuffer): ArrayBuffer {
  const numSamples = buffer.length;
  const pcm = new DataView(new ArrayBuffer(44 + numSamples * 2));
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) pcm.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  pcm.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  pcm.setUint32(16, 16, true);
  pcm.setUint16(20, 1, true);
  pcm.setUint16(22, 1, true);
  pcm.setUint32(24, buffer.sampleRate, true);
  pcm.setUint32(28, buffer.sampleRate * 2, true);
  pcm.setUint16(32, 2, true);
  pcm.setUint16(34, 16, true);
  writeStr(36, 'data');
  pcm.setUint32(40, numSamples * 2, true);

  const channel = buffer.getChannelData(0);
  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const sample = Math.max(-1, Math.min(1, channel[i] ?? 0));
    pcm.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
    offset += 2;
  }
  return pcm.buffer;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function blobToRecordedPayload(
  blob: Blob,
  fallbackMime: string,
): Promise<{ base64: string; mimeType: string }> {
  const arrayBuf = await blob.arrayBuffer();
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx && typeof OfflineAudioContext !== 'undefined') {
      const decodeCtx = new AudioCtx();
      try {
        const decoded = await decodeCtx.decodeAudioData(arrayBuf.slice(0));
        const targetRate = 16000;
        const targetFrames = Math.max(1, Math.ceil(decoded.duration * targetRate));
        const offline = new OfflineAudioContext(1, targetFrames, targetRate);
        const src = offline.createBufferSource();
        src.buffer = decoded;
        src.connect(offline.destination);
        src.start(0);
        const rendered = await offline.startRendering();
        const wavBuf = encodeWav16kFromAudioBuffer(rendered);
        return { base64: bytesToBase64(new Uint8Array(wavBuf)), mimeType: 'audio/wav' };
      } finally {
        await decodeCtx.close().catch(() => {});
      }
    }
  } catch {
    // Fall back to native MediaRecorder blob bytes if browser decode fails
  }
  return { base64: bytesToBase64(new Uint8Array(arrayBuf)), mimeType: fallbackMime };
}

export class MicrophoneMonitor {
  private stream: MediaStream | null = null;
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private rafId: number | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];

  public async start(
    onLevels: (bars: number[]) => void,
    options?: { recordAudio?: boolean },
  ): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('NotAllowedError');
    }

    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      this.audioCtx = new AudioCtx();
      const source = this.audioCtx.createMediaStreamSource(this.stream);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 64;
      source.connect(this.analyser);

      const dataArray = new Uint8Array(this.analyser.frequencyBinCount);
      const tick = () => {
        if (!this.analyser) return;
        this.analyser.getByteFrequencyData(dataArray);
        const bars: number[] = [];
        const step = Math.max(1, Math.floor(dataArray.length / 16));
        for (let i = 0; i < 16; i++) {
          const val = dataArray[i * step] ?? 0;
          bars.push(Math.max(0.12, Math.min(1, val / 190)));
        }
        onLevels(bars);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    if (options?.recordAudio && typeof MediaRecorder !== 'undefined') {
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';
      this.chunks = [];
      this.mediaRecorder = mimeType
        ? new MediaRecorder(this.stream, { mimeType })
        : new MediaRecorder(this.stream);
      this.mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) this.chunks.push(e.data);
      };
      this.mediaRecorder.start(250);
    }
  }

  public async stopAndGetRecording(): Promise<{ base64: string; mimeType: string } | null> {
    let recording: { base64: string; mimeType: string } | null = null;

    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      recording = await new Promise((resolve) => {
        const rec = this.mediaRecorder!;
        rec.onstop = async () => {
          if (!this.chunks.length) {
            resolve(null);
            return;
          }
          const rawMime = (rec.mimeType || 'audio/webm').split(';')[0];
          const blob = new Blob(this.chunks, { type: rawMime });
          if (blob.size < 400) {
            resolve(null);
            return;
          }
          resolve(await blobToRecordedPayload(blob, rawMime));
        };
        rec.stop();
      });
    }

    this.cleanup();
    return recording;
  }

  public cleanup(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.analyser = null;
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        track.stop();
      }
      this.stream = null;
    }
    this.mediaRecorder = null;
    this.chunks = [];
  }
}

export function createBrowserRecognizer(langPref: LanguagePreference): SpeechRecognitionLike | null {
  const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Ctor) return null;
  const recognition = new Ctor();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;
  recognition.lang = getRecognitionLocale(langPref);
  return recognition;
}

function cleanTextForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[*_`#>]/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function pickBestIndianVoice(
  voices: SpeechSynthesisVoice[],
  lang: SupportedLanguage,
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  if (lang === 'hi') {
    return (
      voices.find((v) => v.lang.toLowerCase().startsWith('hi-in')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('hi')) ||
      voices.find((v) => /hindi/i.test(v.name)) ||
      voices.find((v) => v.lang.toLowerCase() === 'en-in') ||
      null
    );
  }
  return (
    voices.find((v) => v.lang.toLowerCase() === 'en-in') ||
    voices.find((v) => /india|raveena|heera|neerja|prabhat/i.test(v.name)) ||
    voices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
    null
  );
}

let activeAudioElement: HTMLAudioElement | null = null;

export function stopAllSpeechPlayback(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  if (activeAudioElement) {
    activeAudioElement.pause();
    activeAudioElement.currentTime = 0;
    activeAudioElement = null;
  }
}

export function speakWithBrowserTts(
  rawText: string,
  lang: SupportedLanguage,
  callbacks?: {
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
    rate?: number;
  },
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    callbacks?.onError?.();
    return false;
  }

  stopAllSpeechPlayback();
  const clean = cleanTextForSpeech(rawText);
  if (!clean) {
    callbacks?.onEnd?.();
    return false;
  }

  const utterance = new SpeechSynthesisUtterance(clean);
  utterance.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
  utterance.rate = callbacks?.rate ?? 0.96;
  utterance.pitch = 1.0;

  const voices = window.speechSynthesis.getVoices();
  const bestVoice = pickBestIndianVoice(voices, lang);
  if (bestVoice) {
    utterance.voice = bestVoice;
  }

  utterance.onstart = () => callbacks?.onStart?.();
  utterance.onend = () => callbacks?.onEnd?.();
  utterance.onerror = () => callbacks?.onError?.();

  window.speechSynthesis.speak(utterance);
  return true;
}

export function playBase64Audio(
  base64: string,
  mimeType: string,
  callbacks?: { onStart?: () => void; onEnd?: () => void; onError?: () => void },
): void {
  stopAllSpeechPlayback();
  const audio = new Audio(`data:${mimeType};base64,${base64}`);
  activeAudioElement = audio;
  audio.onplay = () => callbacks?.onStart?.();
  audio.onended = () => {
    activeAudioElement = null;
    callbacks?.onEnd?.();
  };
  audio.onerror = () => {
    activeAudioElement = null;
    callbacks?.onError?.();
  };
  audio.play().catch(() => {
    activeAudioElement = null;
    callbacks?.onError?.();
  });
}
