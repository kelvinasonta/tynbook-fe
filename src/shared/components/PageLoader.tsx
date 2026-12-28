import { Loader2 } from 'lucide-react';

interface PageLoaderProps {
  label?: string;
  minHeightClass?: string;
}

export function PageLoader({
  label = 'Loading...',
  minHeightClass = 'min-h-[280px] py-16',
}: PageLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-2.5 px-6 text-center ${minHeightClass}`.trim()}
    >
      <Loader2 className="h-6 w-6 animate-spin text-[#0B5D38]" />
      <p className="text-sm font-medium text-[#667085]">{label}</p>
    </div>
  );
}
