import type { Business } from '@shared/types';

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

  const brandBg = business?.brand_color || '#0B5D38';
  const accentColor = business?.accent_color || '#9FE624';

  return (
    <div
      style={{ backgroundColor: brandBg }}
      className={`rounded-xl text-white ${
        compact ? 'px-4 py-3.5' : 'px-6 py-5 sm:px-7 sm:py-6'
      }`}
    >
      <div
        className={`flex flex-col ${
          compact ? 'gap-2.5' : 'gap-4 sm:flex-row sm:items-center sm:justify-between'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {business?.logo_url ? (
              <img
                src={business.logo_url}
                alt={`${businessName} logo`}
                className={`${compact ? 'h-9 w-9' : 'h-11 w-11'} shrink-0 rounded-full border border-white/20 bg-white object-cover`}
              />
            ) : (
              <div
                className={`flex shrink-0 items-center justify-center rounded-full bg-white font-extrabold text-[#0F1F17] ${
                  compact ? 'h-9 w-9 text-xs' : 'h-11 w-11 text-sm'
                }`}
              >
                {initials || '₦'}
              </div>
            )}
            <div className="min-w-0">
              <div className="truncate text-sm font-bold tracking-tight text-white sm:text-base">
                {businessName}
              </div>
              {business?.tagline && !compact && (
                <div className="truncate text-[11px] text-[#D1D5DB]">{business.tagline}</div>
              )}
              <div className="truncate text-xs text-white/75">
                {business?.email || business?.phone || 'Configure business email in Settings'}
              </div>
            </div>
          </div>

          {compact && documentNumber && (
            <span
              style={{ color: accentColor }}
              className="shrink-0 rounded-md bg-white/10 px-2 py-0.5 font-mono text-[10px] font-semibold"
            >
              {documentLabel ? `${documentLabel} · ` : ''}
              {documentNumber}
            </span>
          )}
        </div>

        <div
          className={`space-y-0.5 text-left text-xs text-white/75 ${
            compact
              ? 'border-t border-white/15 pt-2 text-[11px]'
              : 'sm:text-right'
          }`}
        >
          {!compact && documentNumber && (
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
            <div className="font-mono text-[11px] text-white/65">
              {business.rc_number ? `RC: ${business.rc_number}` : ''}
              {business.rc_number && business.tin ? ' · ' : ''}
              {business.tin ? `TIN: ${business.tin}` : ''}
            </div>
          )}
          {business?.bank_name && business?.account_number && (
            <div className="text-[11px] text-white/65">
              {business.bank_name} · <span className="font-mono text-white">{business.account_number}</span>
            </div>
          )}
          {!compact && business?.website && (
            <div className="text-[11px] text-white/65">{business.website}</div>
          )}
        </div>
      </div>
    </div>
  );
}
