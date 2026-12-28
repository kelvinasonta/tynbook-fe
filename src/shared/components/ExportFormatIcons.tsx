export function ExcelLogoIcon({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Workbook sheet */}
      <rect x="9" y="4" width="19" height="24" rx="2.5" fill="#185C37" />
      <path d="M18.5 4H25.5C26.88 4 28 5.12 28 6.5V11H18.5V4Z" fill="#21A366" />
      <rect x="9" y="11" width="9.5" height="6" fill="#107C41" />
      <rect x="18.5" y="11" width="9.5" height="6" fill="#33C481" />
      <rect x="9" y="17" width="9.5" height="5.5" fill="#185C37" />
      <rect x="18.5" y="17" width="9.5" height="5.5" fill="#21A366" />
      <path d="M18.5 22.5H28V25.5C28 26.88 26.88 28 25.5 28H18.5V22.5Z" fill="#107C41" />
      {/* Front X tile */}
      <rect x="4" y="8" width="15" height="16" rx="2.2" fill="#107C41" />
      <path
        d="M8.4 11.6H10.6L11.8 14.3L13.1 11.6H15.2L12.9 16L15.3 20.4H13.1L11.7 17.6L10.3 20.4H8.2L10.6 16L8.4 11.6Z"
        fill="white"
      />
    </svg>
  );
}

export function CsvLogoIcon({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Document body */}
      <path
        d="M8 4C6.89543 4 6 4.89543 6 6V26C6 27.1046 6.89543 28 8 28H24C25.1046 28 26 27.1046 26 26V10.5L19.5 4H8Z"
        fill="#F8FAFC"
        stroke="#CBD5E1"
        strokeWidth="1.5"
      />
      {/* Folded corner */}
      <path d="M19.5 4V10.5H26L19.5 4Z" fill="#E2E8F0" />
      {/* Subtle table lines */}
      <path d="M10 10.5H16.5M10 13.5H22" stroke="#CBD5E1" strokeWidth="1.4" strokeLinecap="round" />
      {/* CSV badge */}
      <rect x="4.5" y="16.5" width="19" height="9" rx="2" fill="#334155" />
      <text
        x="14"
        y="23"
        textAnchor="middle"
        fill="white"
        fontSize="6.8"
        fontWeight="700"
        fontFamily="system-ui, -apple-system, sans-serif"
        letterSpacing="0.4"
      >
        CSV
      </text>
    </svg>
  );
}
