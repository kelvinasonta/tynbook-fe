export function Preloader({ label = 'Loading TynBook...' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#F9FAFB] px-4"
    >
      <div className="flex flex-col items-center gap-4">
        <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0B5D38] shadow-lg ring-1 ring-black/5">
          <span className="text-xl font-extrabold tracking-tight text-white">₦</span>
          <span className="absolute -inset-1 animate-ping rounded-2xl bg-[#0B5D38]/20" style={{ animationDuration: '1.8s' }} />
        </div>

        <div className="text-center">
          <div className="text-sm font-bold tracking-tight text-[#101828]">TynBook</div>
          <div className="mt-0.5 text-xs font-medium text-[#667085]">{label}</div>
        </div>

        <div className="h-1 w-40 overflow-hidden rounded-full bg-[#EAECF0]">
          <div className="h-full w-1/2 animate-[pulse_1.2s_ease-in-out_infinite] rounded-full bg-gradient-to-r from-[#0B5D38] to-[#067647]" />
        </div>
      </div>
    </div>
  );
}
