export type SupportedLanguage = 'hi' | 'en' | 'hinglish';
export type LanguagePreference = SupportedLanguage | 'auto';

export interface LanguageDetectionResult {
  detected: SupportedLanguage;
  responseLanguage: SupportedLanguage;
  confidence: 'high' | 'medium' | 'fallback';
  script: 'devanagari' | 'latin' | 'mixed';
  matchedHinglishMarkers: string[];
  bcp47: string;
}

const DEVANAGARI_REGEX = /[\u0900-\u097F]/g;
const LATIN_LETTER_REGEX = /[a-zA-Z]/g;

// High-precision Romanized Hindi lexical markers that do not collide with common English words.
const HINGLISH_MARKERS = new Set([
  'mujhe', 'mujhko', 'mera', 'meri', 'mere', 'hum', 'humko', 'hamara', 'hamari',
  'aap', 'aapko', 'aapka', 'tum', 'tumko', 'tumhara', 'kya', 'kyu', 'kyun',
  'kyuki', 'kyunki', 'kaise', 'kaisa', 'kaisi', 'kahan', 'kaha', 'kab', 'kaun',
  'samjhao', 'samjha', 'samjhaie', 'samjhayein', 'samajh', 'samajhna', 'samjho',
  'batao', 'bataye', 'batayein', 'batana', 'sikhao', 'padhao', 'padhna', 'padhai',
  'karo', 'karna', 'karein', 'karen', 'karke', 'kiya', 'hota', 'hoti', 'hote',
  'hua', 'hui', 'hai', 'hain', 'hoon', 'hun', 'tha', 'thi', 'the', 'mein',
  'isko', 'usko', 'isse', 'uske', 'iska', 'uska', 'inki', 'unki', 'yeh', 'woh',
  'aur', 'lekin', 'magar', 'agar', 'toh', 'phir', 'phirse', 'abhi', 'tabhi',
  'nahi', 'nahin', 'naa', 'mat', 'bilkul', 'thik', 'theek', 'accha', 'achha',
  'aasan', 'asan', 'saral', 'bhasha', 'bhashaa', 'matlab', 'udaaharan', 'udhaaran',
  'chahiye', 'sakta', 'sakte', 'sakti', 'wala', 'wali', 'wale', 'bhi', 'bahut',
  'thoda', 'zyada', 'jyada', 'kam', 'sab', 'kuch', 'koi', 'jisme', 'jisse',
  'banate', 'banata', 'banati', 'sawal', 'jawab', 'prashn', 'uttar', 'ganit',
  'vigyan', 'itihas', 'bhugol', 'likho', 'sunao', 'dobara', 'ekdum', 'pehle',
  'baad', 'andar', 'baahar', 'upar', 'neeche', 'saath', 'bina', 'liye', 'liya',
  'diya', 'dekh', 'dekho', 'suno', 'bolo', 'yaad', 'madad', 'kripaya', 'dhanyavaad',
  'shukriya', 'namaste', 'hinglish', 'tarah', 'tarike', 'tareeke',
]);

/**
 * Checks whether the learner explicitly requested a specific output language
 * within their message (e.g. "in simple English", "Hindi mein", "Hinglish mein").
 */
export function detectExplicitLanguageRequest(text: string): SupportedLanguage | null {
  const lower = text.toLowerCase();

  if (/\b(in\s+(simple\s+|easy\s+)?english|english\s+mein|english\s+me|angrezi\s+mein)\b/.test(lower)) {
    return 'en';
  }
  if (/\b(in\s+hinglish|hinglish\s+mein|hinglish\s+me|hindi\s+and\s+english|mix\s+language)\b/.test(lower)) {
    return 'hinglish';
  }
  if (/\b(in\s+(simple\s+|easy\s+|pure\s+|shuddh\s+)?hindi|hindi\s+mein|hindi\s+me|हिन्दी\s+में|हिंदी\s+में)\b/.test(lower)) {
    return 'hi';
  }
  return null;
}

/**
 * Detects Hindi (Devanagari), Hinglish (Romanized Hindi + English code-switching),
 * or English from text input, and resolves the ideal educational response language.
 */
export function detectLanguage(
  text: string,
  userPreference: LanguagePreference = 'auto',
  conversationLanguage?: SupportedLanguage,
): LanguageDetectionResult {
  const trimmed = text.trim();
  const devanagariCount = (trimmed.match(DEVANAGARI_REGEX) || []).length;
  const latinCount = (trimmed.match(LATIN_LETTER_REGEX) || []).length;

  const words = trimmed
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s']/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const matchedMarkers = words.filter((w) => HINGLISH_MARKERS.has(w));
  const explicitRequest = detectExplicitLanguageRequest(trimmed);

  let detected: SupportedLanguage;
  let confidence: 'high' | 'medium' | 'fallback' = 'medium';
  let script: 'devanagari' | 'latin' | 'mixed' = 'latin';

  if (devanagariCount > 0 && latinCount === 0) {
    detected = 'hi';
    script = 'devanagari';
    confidence = 'high';
  } else if (devanagariCount > 0 && latinCount > 0) {
    script = 'mixed';
    // Technical English terms inside a mostly Devanagari sentence stay Hindi;
    // heavy Latin + Devanagari code-switching maps to Hindi or Hinglish cleanly.
    detected = devanagariCount >= latinCount * 0.45 ? 'hi' : 'hinglish';
    confidence = 'high';
  } else if (matchedMarkers.length >= 2 || (matchedMarkers.length === 1 && words.length <= 5)) {
    detected = 'hinglish';
    script = 'latin';
    confidence = 'high';
  } else if (matchedMarkers.length === 1) {
    detected = 'hinglish';
    script = 'latin';
    confidence = 'medium';
  } else if (words.length >= 3) {
    detected = 'en';
    script = 'latin';
    confidence = 'high';
  } else {
    // Very short / ambiguous input (e.g. "Photosynthesis?" or "OK" or "Next")
    const fallbackLang: SupportedLanguage =
      userPreference !== 'auto'
        ? userPreference
        : conversationLanguage || 'en';
    detected = fallbackLang;
    script = 'latin';
    confidence = 'fallback';
  }

  let responseLanguage: SupportedLanguage;
  if (explicitRequest) {
    responseLanguage = explicitRequest;
  } else if (confidence === 'high') {
    // Respect the language the user actually spoke/wrote in when clearly detected,
    // unless they asked a single keyword or locked non-auto preference on an ambiguous turn.
    responseLanguage = detected;
  } else if (userPreference !== 'auto') {
    responseLanguage = userPreference;
  } else {
    responseLanguage = detected;
  }

  // Note: If a user manually selected 'hi', 'en', or 'hinglish' in the UI, and the prompt
  // doesn't contradict it with an explicit request or clear different language, keep their preference.
  if (!explicitRequest && userPreference !== 'auto' && confidence !== 'high') {
    responseLanguage = userPreference;
  }

  return {
    detected,
    responseLanguage,
    confidence,
    script,
    matchedHinglishMarkers: Array.from(new Set(matchedMarkers)),
    bcp47: toBcp47Locale(responseLanguage),
  };
}

export function toBcp47Locale(lang: SupportedLanguage): string {
  switch (lang) {
    case 'hi':
      return 'hi-IN';
    case 'hinglish':
      return 'en-IN';
    case 'en':
    default:
      return 'en-IN';
  }
}
