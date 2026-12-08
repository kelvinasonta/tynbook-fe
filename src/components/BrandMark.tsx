export function BrandMark({
  size = 'md',
  tone = 'dark',
}: {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'dark' | 'lime' | 'quiet';
}) {
  const dims =
    size === 'sm'
      ? 'h-7 w-7 text-sm rounded-lg'
      : size === 'lg'
        ? 'h-11 w-11 text-lg rounded-xl'
        : 'h-8 w-8 text-sm rounded-lg';

  const colors =
    tone === 'quiet'
      ? 'bg-[#0B5D38] text-white'
      : tone === 'lime'
        ? 'bg-[#A3E635] text-[#072A19]'
        : 'bg-[#0B3B24] text-[#A3E635] ring-1 ring-white/10';

  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center font-bold ${dims} ${colors}`}
      aria-hidden="true"
    >
      ₦
    </div>
  );
}

export function UserAvatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const dims =
    size === 'sm'
      ? 'h-8 w-8 text-xs'
      : size === 'lg'
        ? 'h-11 w-11 text-sm'
        : 'h-9 w-9 text-xs';

  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center rounded-full border border-[#D8E2DC] bg-[#ECFDF3] font-bold text-[#0B3B24] ${dims}`}
      aria-hidden="true"
    >
      {initials || 'CN'}
    </div>
  );
}
