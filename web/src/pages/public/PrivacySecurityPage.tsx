import { Database, Lock, MicOff, ShieldCheck, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Button } from '../../components/ui/Button';
import { Badge, Card } from '../../components/ui/Card';

export function PrivacySecurityPage() {
  return (
    <PublicLayout>
      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 space-y-8">
        <div className="space-y-3">
          <Badge tone="emerald">Privacy & Security</Badge>
          <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl dark:text-white">
            Student safety, microphone transparency, and full history control
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300">
            Learners and teachers trust SikshaVoice AI with their questions. Every layer is designed to respect privacy and protect credentials.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {[
            {
              icon: MicOff,
              title: 'Zero Background Recording',
              body: 'The microphone only activates after an explicit button press and releases the audio stream immediately when you stop speaking.',
            },
            {
              icon: Lock,
              title: 'Server-Side AI Key Isolation',
              body: 'Gemini and fallback model credentials live strictly on the Node.js server environment — never bundled into browser code.',
            },
            {
              icon: Database,
              title: 'Row-Level Database Protection',
              body: 'Conversations, saved learning, and profiles are isolated per authenticated user via strict Supabase RLS policies and server token verification.',
            },
            {
              icon: Trash2,
              title: 'One-Click History Deletion',
              body: 'Students can delete individual sessions or wipe their entire conversation history directly from History or Profile Settings.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="p-6">
                <Icon className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">{item.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{item.body}</p>
              </Card>
            );
          })}
        </div>

        <Card className="flex flex-col gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Questions about school deployment or data policies?
            </p>
          </div>
          <Link to="/contact"><Button size="sm">Contact Our Team</Button></Link>
        </Card>
      </section>
    </PublicLayout>
  );
}
