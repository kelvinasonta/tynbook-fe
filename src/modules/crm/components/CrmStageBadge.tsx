import { STAGE_BADGE_STYLES } from '../types';

export function CrmStageBadge({ stage }: { stage: string }) {
  const cls = STAGE_BADGE_STYLES[stage] ?? 'bg-[#F9FAFB] text-[#667085] border-[#EAECF0]';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${cls}`}
    >
      {stage.replace(/_/g, ' ')}
    </span>
  );
}
