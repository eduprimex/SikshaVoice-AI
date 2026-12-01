import { ClipboardList, FileText, GraduationCap, Share2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Button } from '../../components/ui/Button';
import { Badge, Card } from '../../components/ui/Card';

export function TeachersPage() {
  return (
    <PublicLayout>
      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 space-y-10">
        <div className="space-y-3">
          <Badge tone="violet">For Teachers & Institutions</Badge>
          <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl dark:text-white">
            Prepare inclusive Hindi, English & Hinglish lessons in minutes
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300">
            SikshaVoice Teacher Studio empowers educators across urban and rural schools to generate simple topic explanations, practice worksheets, and classroom lesson plans tailored to their students’ language.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          {[
            {
              icon: FileText,
              title: 'Topic Explanations',
              body: 'Generate voice-friendly concept notes with everyday Indian analogies in Hindi, Hinglish, or English.',
            },
            {
              icon: ClipboardList,
              title: 'Practice Question Sets',
              body: 'Create balanced MCQs, short-answer questions, and marking keys aligned to your grade level.',
            },
            {
              icon: GraduationCap,
              title: '35-Minute Lesson Plans',
              body: 'Structured warm-ups, concept walkthroughs, classroom activities, and oral recap checks.',
            },
            {
              icon: Share2,
              title: 'Modular Shared Resource Library',
              body: 'Save generated materials to your repository and share them across classrooms seamlessly.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="p-6">
                <Icon className="h-6 w-6 text-violet-600 dark:text-violet-400" />
                <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">{item.title}</h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{item.body}</p>
              </Card>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-3">
          <Link to="/teacher-studio"><Button variant="secondary">Get Started</Button></Link>
          <Link to="/contact"><Button variant="outline">Partner with SikshaVoice</Button></Link>
        </div>
      </section>
    </PublicLayout>
  );
}
