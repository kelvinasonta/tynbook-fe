import type { ReactNode } from 'react';

interface StepHeaderProps {
  step: number;
  total: number;
  title: string;
  description: string;
  icon: ReactNode;
  optional?: boolean;
  highlight?: boolean;
}

export function StepHeader({
  step,
  total,
  title,
  description,
  icon,
  optional = false,
  highlight = false,
}: StepHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[#E5EAE7] pb-4">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#52635A] tabular-nums">
            Step {step} of {total}
          </span>
          {optional && (
            <span className="rounded-full border border-[#E5EAE7] bg-[#F8FAF9] px-2 py-0.5 text-[10px] font-medium text-[#52635A]">
              Optional
            </span>
          )}
        </div>
        <h2 className="mt-1 text-lg font-bold tracking-tight text-[#0F1F17]">{title}</h2>
        <p className="mt-1 text-xs leading-relaxed text-[#52635A]">{description}</p>
      </div>
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
          highlight
            ? 'border-[#0B5D38] bg-[#ECFDF3] text-[#0B5D38]'
            : 'border-[#E5EAE7] bg-[#F8FAF9] text-[#0F1F17]'
        }`}
      >
        {icon}
      </div>
    </div>
  );
}
