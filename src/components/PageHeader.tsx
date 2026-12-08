import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EAECF0] pb-4">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight text-[#101828] sm:text-[22px]">{title}</h1>
        {subtitle && <p className="mt-1 text-[13px] text-[#667085]">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
