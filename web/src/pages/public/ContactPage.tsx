import { CheckCircle2, Mail, Send } from 'lucide-react';
import React, { useState } from 'react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Button } from '../../components/ui/Button';
import { Badge, Card } from '../../components/ui/Card';
import { apiFetch } from '../../lib/api';

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('student');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submittedId, setSubmittedId] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch<{ id: string; message: string }>('/api/contact', {
        method: 'POST',
        body: JSON.stringify({ name, email, role, subject, message }),
      });
      setSubmittedId(res.id);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="space-y-3">
          <Badge tone="blue">Contact</Badge>
          <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl dark:text-white">
            Connect with SikshaVoice AI
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300">
            Reach out for school pilots, teacher onboarding, accessibility feedback, or Build for Bharat collaboration.
          </p>
        </div>

        <Card className="mt-8 p-6 sm:p-8">
          {submittedId ? (
            <div className="space-y-4 py-6 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">Message Received</h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Thank you for reaching out. Reference ID: <span className="font-mono font-semibold">{submittedId.slice(0, 8)}</span>
              </p>
              <Button variant="outline" onClick={() => setSubmittedId('')}>
                Send Another Inquiry
              </Button>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Full Name
                  </label>
                  <input
                    id="contact-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-role" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                    I am a
                  </label>
                  <select
                    id="contact-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    <option value="student">Student / Learner</option>
                    <option value="teacher">Teacher / Educator</option>
                    <option value="institution">School / NGO / Institution</option>
                    <option value="partner">Challenge Jury / Partner</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="contact-subject" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Subject
                  </label>
                  <input
                    id="contact-subject"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g., School Pilot Inquiry"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-msg" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Message
                </label>
                <textarea
                  id="contact-msg"
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share how we can help..."
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              {error && (
                <p role="alert" className="rounded-xl bg-rose-50 px-4 py-2.5 text-sm text-rose-700 dark:bg-rose-950/60 dark:text-rose-200">
                  {error}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4">
                <span className="inline-flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <Mail className="h-4 w-4" />
                  Stored securely in SikshaVoice database
                </span>
                <Button type="submit" loading={loading}>
                  <Send className="h-4 w-4" />
                  Send Message
                </Button>
              </div>
            </form>
          )}
        </Card>
      </section>
    </PublicLayout>
  );
}
