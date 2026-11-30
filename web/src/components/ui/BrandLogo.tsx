export function BrandLogo({
  size = 'md',
  className = '',
}: {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const sizes = {
    sm: 'h-8 w-8 rounded-lg p-1',
    md: 'h-10 w-10 rounded-xl p-1.5',
    lg: 'h-14 w-14 rounded-2xl p-2',
  };

  return (
    <div
      className={`flex shrink-0 items-center justify-center bg-white shadow-sm ring-1 ring-slate-200/90 dark:ring-white/15 ${sizes[size]} ${className}`}
    >
      <img
        src="/icons/logo.png"
        alt="SikshaVoice AI logo"
        className="h-full w-full object-contain"
      />
    </div>
  );
}
