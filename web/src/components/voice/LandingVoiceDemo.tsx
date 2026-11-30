import { ArrowRight, Mic, Square, Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { speakWithBrowserTts, stopAllSpeechPlayback } from '../../lib/speech';
import type { SupportedLanguage } from '../../types';
import { Button } from '../ui/Button';
import { Badge, Card } from '../ui/Card';
import { WaveformVisualizer } from '../ui/WaveformVisualizer';

interface DemoScenario {
  id: SupportedLanguage;
  label: string;
  tag: string;
  studentQuestion: string;
  teacherAnswer: string;
  followUpQuestion: string;
  followUpAnswer: string;
}

const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'hinglish',
    label: 'Hinglish',
    tag: 'Code-Switching Ready',
    studentQuestion: 'Mujhe photosynthesis samjhao.',
    teacherAnswer:
      'Photosynthesis ek process hai jisme plants sunlight ki help se apna food banate hain. Leaves ke andar chlorophyll sunlight ko pakadta hai, aur water + carbon dioxide milkar glucose aur oxygen banate hain.',
    followUpQuestion: 'Isko aur easy language mein explain karo.',
    followUpAnswer:
      'Bilkul! Imagine a plant making its own food in a kitchen — sunlight gas stove hai, water aur carbon dioxide ingredients hain, aur plant ke leaves uski kitchen hain.',
  },
  {
    id: 'hi',
    label: 'हिन्दी (Hindi)',
    tag: 'Devanagari Voice',
    studentQuestion: 'प्रकाश संश्लेषण क्या होता है?',
    teacherAnswer:
      'प्रकाश संश्लेषण वह प्रक्रिया है जिसमें हरे पौधे सूर्य के प्रकाश, पानी और कार्बन डाइऑक्साइड की मदद से अपना भोजन बनाते हैं और हमें ऑक्सीजन देते हैं।',
    followUpQuestion: 'इसका एक आसान उदाहरण बताओ।',
    followUpAnswer:
      'जैसे घर की रसोई में भोजन पकता है, वैसे ही पौधे की हरी पत्तियां धूप की ऊर्जा से अपना भोजन तैयार करती हैं।',
  },
  {
    id: 'en',
    label: 'Simple English',
    tag: 'Clear Indian English',
    studentQuestion: 'Explain photosynthesis in simple English.',
    teacherAnswer:
      'Photosynthesis is the process through which green plants make their own food using sunlight, water from the soil, and carbon dioxide from the air.',
    followUpQuestion: 'Give me one quick revision tip.',
    followUpAnswer:
      'Remember: Photo means light, and synthesis means putting together — plants use light to put food together!',
  },
];

export function LandingVoiceDemo() {
  const [selectedLang, setSelectedLang] = useState<SupportedLanguage>('hinglish');
  const [speaking, setSpeaking] = useState(false);

  const active = DEMO_SCENARIOS.find((s) => s.id === selectedLang) ?? DEMO_SCENARIOS[0];

  useEffect(() => {
    return () => stopAllSpeechPlayback();
  }, []);

  const handlePlaySample = () => {
    if (speaking) {
      stopAllSpeechPlayback();
      setSpeaking(false);
      return;
    }

    const script = `${active.teacherAnswer} ... ${active.followUpAnswer}`;
    setSpeaking(true);
    const ok = speakWithBrowserTts(script, active.id, {
      onEnd: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
    if (!ok) setSpeaking(false);
  };

  return (
    <Card glass className="overflow-hidden border-blue-200/70 p-5 sm:p-7 dark:border-blue-900/60">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-slate-800/80">
        <div>
          <Badge tone="blue">{active.tag}</Badge>
          <h3 className="mt-2 text-lg font-extrabold text-slate-900 dark:text-white">
            Interactive Voice Conversation Preview
          </h3>
        </div>
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Sample languages">
          {DEMO_SCENARIOS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selectedLang === item.id}
              onClick={() => {
                stopAllSpeechPlayback();
                setSpeaking(false);
                setSelectedLang(item.id);
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                selectedLang === item.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 space-y-3.5 text-sm">
        <div className="flex justify-end">
          <div className="max-w-[88%] rounded-2xl rounded-tr-sm bg-blue-600 px-4 py-3 text-white shadow-sm">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-blue-100">
              Student (Voice)
            </span>
            <p className="mt-0.5 font-medium">{active.studentQuestion}</p>
          </div>
        </div>

        <div className="flex justify-start">
          <div className="max-w-[92%] rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-4 py-3 text-slate-800 dark:border-slate-700 dark:bg-[#0D1A3B] dark:text-slate-100">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
              SikshaVoice Teacher
            </span>
            <p className="mt-0.5 leading-relaxed">{active.teacherAnswer}</p>
          </div>
        </div>

        <div className="flex justify-end">
          <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-blue-600/90 px-4 py-2.5 text-white">
            <p className="font-medium">{active.followUpQuestion}</p>
          </div>
        </div>

        <div className="flex justify-start">
          <div className="max-w-[92%] rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-4 py-3 text-slate-800 dark:border-slate-700 dark:bg-[#0D1A3B] dark:text-slate-100">
            <p className="leading-relaxed">{active.followUpAnswer}</p>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-col items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/90 p-4 sm:flex-row dark:border-slate-800 dark:bg-slate-950/60">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={handlePlaySample}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white transition-colors ${
              speaking ? 'bg-rose-600 hover:bg-rose-700' : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {speaking ? (
              <>
                <Square className="h-3.5 w-3.5 fill-current" />
                Stop Voice Preview
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4" />
                Listen with Device Voice
              </>
            )}
          </button>
          <WaveformVisualizer active={false} speaking={speaking} barsCount={10} className="h-8" />
        </div>

        <Link to="/try">
          <Button variant="secondary" size="sm">
            <Mic className="h-4 w-4" />
            Try Live Assistant
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>
    </Card>
  );
}
