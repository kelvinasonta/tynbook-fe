export function StatusPill({
  status,
  map,
}: {
  status: string;
  map: Record<string, string>;
}) {
  const cls = map[status] ?? 'bg-[#F9FAFB] text-[#4B5563] border-[#EAECF0]';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${cls}`}
    >
      {status.replace(/_/g, ' ')}
    </span>
  );
}
