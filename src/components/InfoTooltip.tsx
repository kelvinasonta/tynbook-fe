import { HelpCircle } from 'lucide-react';
import { useId } from 'react';

interface InfoTooltipProps {
  text: string;
  label?: string;
}

export function InfoTooltip({ text, label = 'More information' }: InfoTooltipProps) {
  const tooltipId = useId();

  return (
    <span className="group relative inline-flex items-center align-middle">
      <button
        type="button"
        aria-label={label}
        aria-describedby={tooltipId}
        className="inline-flex h-4 w-4 items-center justify-center rounded-full text-[#98A2B3] transition hover:text-[#1B212D] focus:outline-none focus:text-[#1B212D]"
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>
      <span
        id={tooltipId}
        role="tooltip"
        className="pointer-events-none invisible absolute bottom-full left-1/2 z-30 mb-1.5 w-60 -translate-x-1/2 rounded-lg border border-[#EBECEE] bg-white px-2.5 py-2 text-[11px] font-normal leading-relaxed text-[#1B212D] opacity-0 shadow-lg transition-opacity duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100"
      >
        {text}
        <span className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-white" />
      </span>
    </span>
  );
}
