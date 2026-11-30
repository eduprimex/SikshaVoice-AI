import { useEffect, useState } from 'react';

interface WaveformVisualizerProps {
  active: boolean;
  speaking?: boolean;
  levels?: number[];
  barsCount?: number;
  className?: string;
}

export function WaveformVisualizer({
  active,
  speaking = false,
  levels,
  barsCount = 16,
  className = '',
}: WaveformVisualizerProps) {
  const [ambientBars, setAmbientBars] = useState<number[]>(() =>
    Array.from({ length: barsCount }, (_, i) => 0.18 + ((i % 4) * 0.08)),
  );

  useEffect(() => {
    if (!speaking || (levels && levels.length > 0)) return;
    const interval = setInterval(() => {
      setAmbientBars(
        Array.from({ length: barsCount }, (_, i) => {
          const wave = Math.abs(Math.sin(Date.now() / 160 + i * 0.55));
          return Math.max(0.18, Math.min(0.95, 0.22 + wave * 0.72));
        }),
      );
    }, 95);
    return () => clearInterval(interval);
  }, [speaking, levels, barsCount]);

  const bars =
    levels && levels.length > 0
      ? levels.slice(0, barsCount)
      : speaking
        ? ambientBars
        : Array.from({ length: barsCount }, (_, i) => {
            const center = (barsCount - 1) / 2;
            const dist = Math.abs(i - center) / center;
            return active ? 0.35 : Math.max(0.16, 0.52 - dist * 0.34);
          });

  return (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center gap-1.5 h-12 ${className}`}
    >
      {bars.map((val, idx) => {
        const heightPct = Math.round(Math.max(14, Math.min(100, val * 100)));
        const colorClass = speaking
          ? 'bg-gradient-to-t from-violet-500 to-blue-400'
          : active
            ? 'bg-gradient-to-t from-blue-600 to-cyan-400'
            : 'bg-slate-300 dark:bg-slate-700';

        return (
          <span
            key={idx}
            style={{ height: `${heightPct}%` }}
            className={`w-1.5 rounded-full transition-all duration-100 ${colorClass}`}
          />
        );
      })}
    </div>
  );
}
