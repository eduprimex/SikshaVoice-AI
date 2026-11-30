import { BookOpen, CheckCircle2, Mic, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Button } from '../../components/ui/Button';
import { Badge, Card } from '../../components/ui/Card';

export function StudentsPage() {
  return (
    <PublicLayout>
      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 space-y-10">
        <div className="space-y-3">
          <Badge tone="blue">For Students</Badge>
          <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl dark:text-white">
            Learn at your own pace, in your own voice
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300">
            Whether you study in CBSE, ICSE, State Boards, college, or self-paced learning, SikshaVoice AI adapts explanations to your level without ever judging how you ask.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="p-6 space-y-3">
            <Mic className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">No Typing Barrier</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Speak doubts naturally — even with imperfect spelling or mixed Hindi-English sentences. Listen to answers while taking notes.
            </p>
          </Card>
          <Card className="p-6 space-y-3">
            <Sparkles className="h-6 w-6 text-violet-600 dark:text-violet-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Ask “Aur Easy Samjhao” Anytime</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Follow up naturally for simpler analogies, step-by-step math help, homework hints, or 3 quick revision questions.
            </p>
          </Card>
        </div>

        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">What your Student Dashboard includes</h2>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 text-sm text-slate-700 dark:text-slate-300">
            <div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> One-tap “Start Speaking” assistant launcher</div>
            <div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> Real conversation history & search</div>
            <div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> Saved explanations readable offline</div>
            <div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> Personalized topic recommendations</div>
          </div>
          <div className="pt-2">
            <Link to="/register"><Button>Create Free Student Account</Button></Link>
          </div>
        </Card>
      </section>
    </PublicLayout>
  );
}
