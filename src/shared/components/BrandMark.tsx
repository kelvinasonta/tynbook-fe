import { useSiteBrand } from '@shared/utils/brand';

export function BrandMark({
  size = 'md',
  tone = 'dark',
}: {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'dark' | 'lime' | 'quiet';
}) {
  const brand = useSiteBrand();
  const dims =
    size === 'sm'
      ? 'h-7 w-7 rounded-lg p-1'
      : size === 'lg'
        ? 'h-11 w-11 rounded-xl p-1.5'
        : 'h-8 w-8 rounded-lg p-1';

  const colors =
    tone === 'quiet'
      ? 'bg-white ring-1 ring-[#EAECF0] shadow-xs'
      : tone === 'lime'
        ? 'bg-white/95 ring-1 ring-[#A3E635]/60 shadow-xs'
        : 'bg-white/95 ring-1 ring-white/20 shadow-xs';

  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden ${dims} ${colors}`}
      aria-hidden="true"
    >
      <img
        src={brand.mark_url}
        alt=""
        className="h-full w-full object-contain"
      />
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
