import { useSearchParams } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { VoiceAssistantCore } from '../../components/voice/VoiceAssistantCore';

export function AssistantPage() {
  const [params] = useSearchParams();
  const conversationId = params.get('conversation');
  const prompt = params.get('prompt') || '';

  return (
    <AppShell>
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            SikshaVoice AI Assistant
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Speak naturally in Hindi, English, or Hinglish — or type your question below.
          </p>
        </div>

        <VoiceAssistantCore
          key={`${conversationId || 'new'}-${prompt}`}
          initialConversationId={conversationId}
          initialPrompt={prompt}
        />
      </div>
    </AppShell>
  );
}
