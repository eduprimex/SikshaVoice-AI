import type { LanguagePreference, SupportedLanguage } from '../types';

export const LANGUAGE_OPTIONS: Array<{
  id: LanguagePreference;
  label: string;
  nativeLabel: string;
  hint: string;
}> = [
  {
    id: 'auto',
    label: 'Auto-Detect',
    nativeLabel: 'अपने आप पहचानें',
    hint: 'Speaks back in the language you speak',
  },
  {
    id: 'hinglish',
    label: 'Hinglish',
    nativeLabel: 'Hindi + English',
    hint: 'Natural everyday mix like a friendly Indian tutor',
  },
  {
    id: 'hi',
    label: 'Hindi',
    nativeLabel: 'हिन्दी',
    hint: 'Clear Devanagari Hindi explanations & voice',
  },
  {
    id: 'en',
    label: 'English',
    nativeLabel: 'Simple English',
    hint: 'Easy-to-understand Indian English',
  },
];

export function formatLanguageLabel(lang: LanguagePreference | SupportedLanguage): string {
  switch (lang) {
    case 'hi':
      return 'हिन्दी (Hindi)';
    case 'hinglish':
      return 'Hinglish';
    case 'en':
      return 'English';
    case 'auto':
    default:
      return 'Auto-Detect';
  }
}

export const QUICK_VOICE_PROMPTS: Array<{
  language: SupportedLanguage;
  label: string;
  prompt: string;
}> = [
  {
    language: 'hinglish',
    label: 'Hinglish · Science',
    prompt: 'Mujhe photosynthesis samjhao.',
  },
  {
    language: 'en',
    label: 'Simple English',
    prompt: 'Explain photosynthesis in simple English.',
  },
  {
    language: 'hinglish',
    label: 'Hinglish · Follow-up',
    prompt: 'Isko aur easy language mein explain karo.',
  },
  {
    language: 'hi',
    label: 'हिन्दी · Maths',
    prompt: 'प्रतिशत (Percentage) निकालना आसान उदाहरण से सिखाओ।',
  },
];
