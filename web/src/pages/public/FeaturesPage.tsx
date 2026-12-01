import {
  Bookmark,
  Brain,
  GraduationCap,
  Languages,
  Mic,
  ShieldCheck,
  Smartphone,
  Volume2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Button } from '../../components/ui/Button';
import { Badge, Card } from '../../components/ui/Card';

const FEATURE_BLOCKS = [
  {
    icon: Mic,
    title: 'Real-Time Voice Capture & Waveform',
    desc: 'Animated microphone CTA, live AudioContext frequency bars, browser SpeechRecognition, and Gemini 3.5 Audio Transcribe fallback.',
  },
  {
    icon: Languages,
    title: 'Hindi, English & Hinglish Code-Switching',
    desc: 'Understands mixed-language questions naturally and responds in the learner’s preferred language without unnecessary translation.',
  },
  {
    icon: Volume2,
    title: 'Spoken Answers with Stop & Repeat',
    desc: 'Instant browser SpeechSynthesis with Indian Hindi/English voice selection plus optional Gemini Neural Voice synthesis.',
  },
  {
    icon: Brain,
    title: 'Educational Tutoring Modes',
    desc: 'Switch between Personal Tutor, Simple Mode, Real-Life Examples, Practice Questions, Homework Help, and Revision Summaries.',
  },
  {
    icon: Bookmark,
    title: 'Offline Saved Explanations',
    desc: 'Bookmark any answer into your Saved Library — cached locally so you can read and listen offline during commutes or low network.',
  },
  {
    icon: GraduationCap,
    title: 'Teacher Studio',
    desc: 'Prepare topic explanations, 5-question quizzes with answer keys, and 35-minute classroom lesson plans in Hindi, English, or Hinglish.',
  },
  {
    icon: Smartphone,
    title: 'Installable Android PWA & Capacitor Ready',
    desc: 'Home-screen installation, bottom app navigation, touch-first sizing, and Capacitor configuration for native Android APK builds.',
  },
  {
    icon: ShieldCheck,
    title: 'Resilient Server-Side AI & Fallback',
    desc: 'API keys stay strictly on the server with rate limiting, input validation, and an OpenAI-compatible secondary fallback adapter.',
  },
];

export function FeaturesPage() {
  return (
    <PublicLayout>
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 space-y-10">
        <div className="max-w-3xl space-y-3">
          <Badge tone="blue">Features</Badge>
          <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl dark:text-white">
            Every feature built for voice-first educational inclusion
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300">
            Explore the complete capabilities available to students and teachers across web and Android.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURE_BLOCKS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/70 dark:text-blue-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-base font-bold text-slate-900 dark:text-white">{item.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{item.desc}</p>
              </Card>
            );
          })}
        </div>

        <Card className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Ready to experience voice-first learning?</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">Try the assistant immediately or jump straight into your workspace.</p>
          </div>
          <div className="flex gap-3">
            <Link to="/try"><Button variant="outline">Try Assistant</Button></Link>
            <Link to="/dashboard"><Button>Get Started</Button></Link>
          </div>
        </Card>
      </section>
    </PublicLayout>
  );
}
