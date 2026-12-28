import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  secondaryAction?: ReactNode;
  compact?: boolean;
  tone?: 'brand' | 'neutral' | 'amber';
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  secondaryAction,
  compact = false,
  tone = 'brand',
}: EmptyStateProps) {
  const iconToneClass =
    tone === 'amber'
      ? 'bg-amber-50 text-amber-700 ring-amber-200/80'
      : tone === 'neutral'
        ? 'bg-[#F8FAF9] text-[#52635A] ring-[#E5EAE7]'
        : 'bg-[#ECFDF3] text-[#0B5D38] ring-[#CDE7D8]/80';

  return (
    <div
      className={`group flex flex-col items-center justify-center text-center ${
        compact ? 'px-4 py-8' : 'px-6 py-14'
      }`}
    >
      <div
        className={`motion-float flex items-center justify-center rounded-2xl ring-1 transition-transform duration-200 group-hover:scale-105 ${
          compact ? 'h-10 w-10' : 'h-12 w-12'
        } ${iconToneClass}`}
      >
        <Icon className={`motion-wiggle ${compact ? 'h-4.5 w-4.5' : 'h-5 w-5'}`} strokeWidth={1.8} />
      </div>
      <h3
        className={`font-semibold tracking-tight text-[#0F1F17] ${
          compact ? 'mt-3 text-xs sm:text-sm' : 'mt-4 text-sm sm:text-base'
        }`}
      >
        {title}
      </h3>
      {description && (
        <p
          className={`mt-1 max-w-sm leading-relaxed text-[#52635A] ${
            compact ? 'text-xs' : 'text-xs sm:text-sm'
          }`}
        >
          {description}
        </p>
      )}
      {(action || secondaryAction) && (
        <div className={`flex flex-wrap items-center justify-center gap-2 ${compact ? 'mt-3.5' : 'mt-5'}`}>
          {action}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}
