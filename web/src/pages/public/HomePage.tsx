import {
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  ChevronDown,
  Globe2,
  GraduationCap,
  HeartHandshake,
  Languages,
  Mic,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Volume2,
  WifiOff,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Badge, Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { WaveformVisualizer } from '../../components/ui/WaveformVisualizer';
import { LandingVoiceDemo } from '../../components/voice/LandingVoiceDemo';
import { useNetwork } from '../../contexts/NetworkContext';

const FEATURES = [
  {
    icon: Mic,
    title: 'Voice-First Learning Flow',
    desc: 'Press one large mic button, speak naturally, and listen to spoken explanations — designed for learners who prefer speaking over typing.',
  },
  {
    icon: Languages,
    title: 'Hindi, English & Hinglish',
    desc: 'Automatic language detection and natural code-switching understanding without forcing formal English.',
  },
  {
    icon: Sparkles,
    title: 'Patient Personal Tutor AI',
    desc: 'Step-by-step explanations, relatable Indian examples, homework guidance, math help, and practice quizzes tailored to your class.',
  },
  {
    icon: WifiOff,
    title: 'Built for Slow Networks & Offline',
    desc: 'Lightweight mobile PWA caches your app shell and saved explanations so revision works even without internet.',
  },
  {
    icon: GraduationCap,
    title: 'Teacher Studio Included',
    desc: 'Educators can generate topic explanations, classroom quizzes, and lesson plans, and share resources with students.',
  },
  {
    icon: ShieldCheck,
    title: 'Privacy & Explicit Mic Control',
    desc: 'Microphone activates only when you tap Speak. Delete any conversation or your full history anytime.',
  },
];

const FAQS = [
  {
    q: 'Can I speak in a mix of Hindi and English (Hinglish)?',
    a: 'Yes. SikshaVoice AI detects Hindi (Devanagari), simple English, and natural Hinglish code-switching such as "Mujhe photosynthesis samjhao" or "Isko aur easy language mein explain karo".',
  },
  {
    q: 'Does SikshaVoice AI record audio in the background?',
    a: 'Never. The microphone is requested only when you explicitly press the microphone button, and stops immediately when you finish speaking.',
  },
  {
    q: 'Does it work on low-end Android phones and slow internet?',
    a: 'Yes. SikshaVoice AI is built as an installable Android-ready Progressive Web App (PWA) with lightweight UI controls, cached app shell, and offline access to your saved study explanations.',
  },
  {
    q: 'Can AI conversations work completely offline?',
    a: 'Live AI reasoning via Google Gemini requires an active internet connection. When you are offline, SikshaVoice AI tells you honestly and gives you full access to your saved explanations with device voice playback.',
  },
  {
    q: 'How can teachers use SikshaVoice AI?',
    a: 'Teachers get a dedicated Teacher Studio to prepare bilingual topic explanations, practice question sets, and classroom lesson plans in minutes.',
  },
];

export function HomePage() {
  const { openInstallModal, isStandalone } = useNetwork();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-white via-slate-50 to-blue-50/40 pt-12 pb-16 sm:pt-16 sm:pb-24 dark:border-slate-800/70 dark:from-[#060D1F] dark:via-[#081229] dark:to-[#0C1938]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 left-1/2 h-96 w-[760px] -translate-x-1/2 rounded-full bg-gradient-to-r from-blue-600/15 via-violet-600/15 to-cyan-500/10 blur-3xl"
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6 space-y-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="blue">Build for Bharat Innovation</Badge>
                <Badge tone="violet">Hindi · English · Hinglish</Badge>
              </div>

              <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.4rem] lg:leading-[1.1] dark:text-white">
                Education Without{' '}
                <span className="bg-gradient-to-r from-blue-600 via-blue-500 to-violet-600 bg-clip-text text-transparent dark:from-blue-400 dark:to-violet-400">
                  Language Barriers.
                </span>
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
                Ask any study question simply by speaking in <strong>Hindi, English, or Hinglish</strong>. SikshaVoice AI listens like a patient personal teacher, explains concepts step by step, and speaks answers aloud — on web and Android.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link to="/dashboard">
                  <Button size="lg">
                    Get Started
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/try">
                  <Button variant="outline" size="lg">
                    <Mic className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    Try Voice Assistant
                  </Button>
                </Link>
                {!isStandalone && (
                  <Button variant="ghost" size="lg" onClick={openInstallModal}>
                    <Smartphone className="h-4 w-4" />
                    Install Android App
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3 border-t border-slate-200/80 pt-6 text-xs sm:text-sm dark:border-slate-800/80">
                <div>
                  <p className="font-extrabold text-slate-900 dark:text-white">3 Languages</p>
                  <p className="text-slate-500 dark:text-slate-400">Hindi, English & Hinglish</p>
                </div>
                <div>
                  <p className="font-extrabold text-slate-900 dark:text-white">Voice + Text</p>
                  <p className="text-slate-500 dark:text-slate-400">Speak or type anytime</p>
                </div>
                <div>
                  <p className="font-extrabold text-slate-900 dark:text-white">Android Ready</p>
                  <p className="text-slate-500 dark:text-slate-400">Installable offline PWA</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <LandingVoiceDemo />
            </div>
          </div>
        </div>
      </section>

      {/* Three-Language Support Strip */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <Badge tone="violet">Multilingual Intelligence</Badge>
          <h2 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-white">
            Speak how you naturally think
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Whether you study in a Hindi-medium school, English-medium classroom, or speak everyday Hinglish at home, SikshaVoice adapts to you — never forcing English.
          </p>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {[
            {
              lang: 'हिन्दी (Hindi)',
              sample: '“न्यूटन के गति के नियम आसान उदाहरण से समझाओ।”',
              note: 'Clear Devanagari explanations + Hindi voice playback when supported by your device or neural voice.',
            },
            {
              lang: 'Hinglish',
              sample: '“Isko aur easy language mein explain karo.”',
              note: 'Natural code-switching understanding — ask in mixed Hindi & English and receive warm, relatable answers.',
            },
            {
              lang: 'Simple English',
              sample: '“Explain fractions step by step for Class 7.”',
              note: 'Jargon-free Indian English explanations tailored to your grade, board, and learning pace.',
            },
          ].map((item) => (
            <Card key={item.lang} className="p-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">{item.lang}</h3>
                <Volume2 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <p className="mt-3 rounded-xl bg-slate-100 p-3 text-sm font-semibold text-slate-800 dark:bg-slate-900 dark:text-blue-200">
                {item.sample}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{item.note}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Feature Showcase */}
      <section className="border-y border-slate-200/80 bg-white py-16 dark:border-slate-800/80 dark:bg-[#081026]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <Badge tone="blue">Platform Capabilities</Badge>
              <h2 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-white">
                Designed for first-time smartphone learners
              </h2>
            </div>
            <Link to="/features" className="text-sm font-bold text-blue-600 hover:underline dark:text-blue-400">
              Explore all features →
            </Link>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <Card key={feat.title} className="p-6 transition-transform duration-150 hover:-translate-y-0.5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/70 dark:text-blue-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">{feat.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{feat.desc}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <Badge tone="emerald">Simple 3-Step Flow</Badge>
          <h2 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-white">
            From your voice to clear understanding
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            {
              step: '01',
              title: 'Tap Speak & Ask Naturally',
              body: 'Press the big microphone button and ask your doubt in Hindi, English, or Hinglish — no complex typing needed.',
            },
            {
              step: '02',
              title: 'Multilingual AI Teacher Thinks',
              body: 'SikshaVoice detects your language, adapts to your class level, and crafts an accurate, step-by-step explanation.',
            },
            {
              step: '03',
              title: 'Listen, Follow Up & Save Offline',
              body: 'Hear the answer spoken aloud, ask follow-up doubts naturally, or save the explanation for offline revision.',
            },
          ].map((item) => (
            <Card key={item.step} className="p-6">
              <span className="text-xs font-extrabold tracking-widest text-blue-600 dark:text-blue-400">
                STEP {item.step}
              </span>
              <h3 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{item.body}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Accessibility & Impact Section */}
      <section className="border-y border-slate-200/80 bg-gradient-to-r from-[#060D1F] via-[#0E1B3E] to-[#17184A] py-16 text-white dark:border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
            <div className="space-y-5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-blue-200">
                <HeartHandshake className="h-3.5 w-3.5" />
                Inclusion & Impact Mission
              </span>
              <h2 className="text-2xl font-extrabold sm:text-4xl">
                Built for learners left out by text-heavy English apps
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-slate-300">
                Millions of students across India understand concepts easily when explained aloud in their own language, yet struggle with complex English menus and tiny keyboards. SikshaVoice AI bridges that gap with large touch controls, screen-reader labels, offline saved notes, and a supportive voice companion.
              </p>
              <div className="grid gap-3 sm:grid-cols-2 text-sm text-slate-200">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>Large accessible buttons & high contrast</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>Reduced motion & screen reader support</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>Android home-screen PWA install</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>Offline revision for saved explanations</span>
                </div>
              </div>
            </div>

            <Card className="border-white/15 bg-white/5 p-6 text-white backdrop-blur-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Globe2 className="h-5 w-5 text-blue-400" />
                  <span className="font-bold">Build for Bharat Architecture</span>
                </div>
                <BookmarkCheck className="h-5 w-5 text-violet-400" />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                One unified platform serving desktop web, mobile browsers, and Android PWA / Capacitor packaging — powered by server-secured Gemini AI with configurable fallback orchestration.
              </p>
              <div className="mt-5 rounded-xl bg-black/25 p-4">
                <WaveformVisualizer active={false} speaking barsCount={14} className="h-10" />
              </div>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link to="/dashboard">
                  <Button>
                    Get Started
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/teachers">
                  <Button variant="outline" className="border-white/25 bg-white/10 text-white hover:bg-white/20">
                    For Teachers
                  </Button>
                </Link>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <Badge tone="blue">FAQ</Badge>
          <h2 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-white">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="mt-8 space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <Card key={item.q} className="overflow-hidden">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-bold text-slate-900 dark:text-white"
                >
                  <span className="text-sm sm:text-base">{item.q}</span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-slate-500 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-slate-100 px-5 py-4 text-sm leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-300">
                    {item.a}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </section>
    </PublicLayout>
  );
}
