import React from 'react';

export function Card({
  children,
  className = '',
  glass = false,
}: {
  children: React.ReactNode;
  className?: string;
  glass?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border border-slate-200/90 dark:border-slate-800/90 ${
        glass
          ? 'glass-surface shadow-lg shadow-slate-950/5 dark:shadow-black/30'
          : 'bg-white dark:bg-[#0B1530] shadow-sm'
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function Badge({
  children,
  tone = 'blue',
  className = '',
}: {
  children: React.ReactNode;
  tone?: 'blue' | 'violet' | 'emerald' | 'amber' | 'rose' | 'slate';
  className?: string;
}) {
  const tones = {
    blue: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/60',
    violet:
      'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/60',
    emerald:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60',
    amber:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60',
    rose: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/60',
    slate:
      'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
