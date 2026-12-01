import { ArrowRight, CheckCircle2, Globe2, HeartHandshake, Mic } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Button } from '../../components/ui/Button';
import { Badge, Card } from '../../components/ui/Card';

export function AboutPage() {
  return (
    <PublicLayout>
      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 space-y-10">
        <div className="space-y-4">
          <Badge tone="blue">About SikshaVoice AI</Badge>
          <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl dark:text-white">
            Making quality education feel like talking to a helpful personal teacher
          </h1>
          <p className="text-base leading-relaxed text-slate-600 dark:text-slate-300">
            SikshaVoice AI was built for the Build for Bharat innovation challenge to solve a foundational gap in Indian EdTech: millions of students know what they want to ask, but struggle with English-only search bars, cramped mobile keyboards, and intimidating dashboards.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              icon: Mic,
              title: 'Voice as the Primary Interface',
              body: 'Learners tap one prominent button and ask doubts out loud in natural Hindi, English, or Hinglish.',
            },
            {
              icon: Globe2,
              title: 'Bharat-First Connectivity',
              body: 'Installable Android PWA with cached screens and offline saved notes built for fluctuating 3G/4G networks.',
            },
            {
              icon: HeartHandshake,
              title: 'Built with Honesty & Care',
              body: 'No fabricated learning progress, no silent background recording, and clear communication when internet or AI keys are missing.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/70 dark:text-blue-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">{item.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{item.body}</p>
              </Card>
            );
          })}
        </div>

        <Card className="p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Unified Web + Android Architecture</h2>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Rather than maintaining two disconnected apps, SikshaVoice AI connects one responsive React + TypeScript PWA (installable on Android and ready for Capacitor APK packaging) to a single secure Node.js + Supabase backend and Google Gemini AI orchestration layer.
          </p>
          <div className="grid gap-2 sm:grid-cols-2 text-sm text-slate-700 dark:text-slate-300">
            <div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> Dedicated student &amp; teacher workspaces</div>
            <div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> Synchronized conversation history</div>
            <div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> Configurable primary + fallback AI models</div>
            <div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> Offline saved study material</div>
          </div>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link to="/dashboard"><Button>Get Started <ArrowRight className="h-4 w-4" /></Button></Link>
            <Link to="/try"><Button variant="outline">Try Voice Assistant</Button></Link>
          </div>
        </Card>
      </section>
    </PublicLayout>
  );
}
