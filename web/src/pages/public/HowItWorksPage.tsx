import { Link } from 'react-router-dom';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Button } from '../../components/ui/Button';
import { Badge, Card } from '../../components/ui/Card';

const PIPELINE_STEPS = [
  { n: '1', title: 'Open Assistant & Press Speak', detail: 'Tap the large animated microphone button — no hidden background listening.' },
  { n: '2', title: 'Explicit Microphone Permission', detail: 'Your browser asks permission clearly; if denied or unavailable, you can type anytime.' },
  { n: '3', title: 'Live Speech Capture & Waveform', detail: 'Audio levels animate in real time while speech is transcribed via Web Speech API or Gemini 3.5 Transcribe.' },
  { n: '4', title: 'Automatic Language Detection', detail: 'SikshaVoice identifies Hindi (Devanagari), English, or Hinglish code-switching and respects your preference.' },
  { n: '5', title: 'Secure AI Educational Reasoning', detail: 'Our Node.js backend routes your question with conversation context to Gemini 4 Hydrogen (or configured fallback).' },
  { n: '6', title: 'Readable Text + Spoken Answer', detail: 'The explanation appears cleanly on screen and plays aloud using Hindi/Indian English voices with Stop & Repeat controls.' },
  { n: '7', title: 'Natural Follow-Ups & Offline Save', detail: 'Ask "Isko aur easy samjhao", request practice questions, or bookmark notes for offline study.' },
];

export function HowItWorksPage() {
  return (
    <PublicLayout>
      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 space-y-10">
        <div className="space-y-3">
          <Badge tone="emerald">How It Works</Badge>
          <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl dark:text-white">
            The 7-stage voice learning loop
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300">
            Every step is engineered to feel effortless for first-time smartphone users while keeping API keys and user data protected.
          </p>
        </div>

        <div className="space-y-4">
          {PIPELINE_STEPS.map((s) => (
            <Card key={s.n} className="flex items-start gap-4 p-5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-sm font-extrabold text-white">
                {s.n}
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">{s.title}</h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{s.detail}</p>
              </div>
            </Card>
          ))}
        </div>

        <div className="flex gap-3">
          <Link to="/try"><Button>Test Voice Flow Live</Button></Link>
          <Link to="/privacy"><Button variant="outline">Read Privacy Safeguards</Button></Link>
        </div>
      </section>
    </PublicLayout>
  );
}
