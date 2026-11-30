import { ShieldCheck, Smartphone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../ui/BrandLogo';

export function PublicFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800/80 dark:bg-[#050B19]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <BrandLogo size="md" />
              <div>
                <p className="text-lg font-extrabold text-slate-900 dark:text-white">SikshaVoice AI</p>
                <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                  Your Voice. Your Language. Your Education.
                </p>
              </div>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Built for Bharat so every learner — whether comfortable in Hindi, English, or Hinglish — can ask questions naturally by voice and learn with confidence.
            </p>
            <div className="flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 dark:border-slate-800">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                Explicit Mic Permission Only
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 dark:border-slate-800">
                <Smartphone className="h-3.5 w-3.5 text-blue-500" />
                Installable Android PWA
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Platform</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li><Link to="/about" className="hover:text-blue-600 dark:hover:text-blue-400">About SikshaVoice</Link></li>
              <li><Link to="/features" className="hover:text-blue-600 dark:hover:text-blue-400">Features</Link></li>
              <li><Link to="/how-it-works" className="hover:text-blue-600 dark:hover:text-blue-400">How It Works</Link></li>
              <li><Link to="/try" className="hover:text-blue-600 dark:hover:text-blue-400">Try Voice Assistant</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Community & Trust</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li><Link to="/students" className="hover:text-blue-600 dark:hover:text-blue-400">For Students</Link></li>
              <li><Link to="/teachers" className="hover:text-blue-600 dark:hover:text-blue-400">For Teachers</Link></li>
              <li><Link to="/privacy" className="hover:text-blue-600 dark:hover:text-blue-400">Privacy & Security</Link></li>
              <li><Link to="/contact" className="hover:text-blue-600 dark:hover:text-blue-400">Contact</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800/80 dark:text-slate-400">
          <p>© {new Date().getFullYear()} SikshaVoice AI · Build for Bharat Innovation Prototype.</p>
          <p>Languages supported: हिन्दी (Hindi) · English · Hinglish</p>
        </div>
      </div>
    </footer>
  );
}
