import { PublicLayout } from '../../components/layout/PublicLayout';
import { Badge } from '../../components/ui/Card';
import { VoiceAssistantCore } from '../../components/voice/VoiceAssistantCore';

export function TryAssistantPage() {
  return (
    <PublicLayout>
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
        <div className="space-y-2">
          <Badge tone="blue">Live Voice Sandbox</Badge>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-white">
            Try SikshaVoice AI Assistant
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Test speaking in Hindi, English, or Hinglish right away, or open your full workspace to save conversation history and offline notes.
          </p>
        </div>

        <VoiceAssistantCore guestMode />
      </section>
    </PublicLayout>
  );
}
