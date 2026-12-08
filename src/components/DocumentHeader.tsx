import type { Business } from '../types';

interface DocumentHeaderProps {
  business?: Partial<Business> | null;
  documentLabel?: string;
  documentNumber?: string;
  compact?: boolean;
}

export function DocumentHeader({
  business,
  documentLabel,
  documentNumber,
  compact = false,
}: DocumentHeaderProps) {
  const businessName = business?.name?.trim() || 'Your Business Name';
  const initials = businessName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');

  const brandBg = business?.brand_color || '#1B212D';
  const accentColor = business?.accent_color || '#C8EE44';

  return (
    <div
      style={{ backgroundColor: brandBg }}
      className={`rounded-xl text-white ${
        compact ? 'px-5 py-4' : 'px-6 py-5 sm:px-7 sm:py-6'
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          {business?.logo_url ? (
            <img
              src={business.logo_url}
              alt={`${businessName} logo`}
              className="h-11 w-11 shrink-0 rounded-full border border-white/20 bg-white object-cover"
            />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-sm font-extrabold text-[#1B212D]">
              {initials || '₦'}
            </div>
          )}
          <div className="min-w-0">
            <div className="truncate text-base font-bold tracking-tight text-white">
              {businessName}
            </div>
            {business?.tagline && (
              <div className="truncate text-[11px] text-[#D1D5DB]">{business.tagline}</div>
            )}
            <div className="truncate text-xs text-[#B3B9C4]">
              {business?.email || business?.phone || 'Configure business email in Settings'}
            </div>
          </div>
        </div>

        <div className="space-y-0.5 text-left text-xs text-[#B3B9C4] sm:text-right">
          {documentNumber && (
            <div
              style={{ color: accentColor }}
              className="font-mono text-xs font-semibold"
            >
              {documentLabel ? `${documentLabel} · ` : ''}
              {documentNumber}
            </div>
          )}
          {business?.address && <div>{business.address}</div>}
          {(business?.rc_number || business?.tin) && (
            <div className="font-mono text-[11px] text-[#9EA4B0]">
              {business.rc_number ? `RC: ${business.rc_number}` : ''}
              {business.rc_number && business.tin ? ' · ' : ''}
              {business.tin ? `TIN: ${business.tin}` : ''}
            </div>
          )}
          {business?.bank_name && business?.account_number && (
            <div className="text-[11px] text-[#9EA4B0]">
              {business.bank_name} · <span className="font-mono text-white">{business.account_number}</span>
            </div>
          )}
          {business?.website && (
            <div className="text-[11px] text-[#9EA4B0]">{business.website}</div>
          )}
        </div>
      </div>
    </div>
  );
}
