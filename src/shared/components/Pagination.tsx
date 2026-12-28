import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PaginationMeta } from '@shared/types';

interface PaginationProps {
  meta: PaginationMeta | null;
  onPageChange: (page: number) => void;
}

export function Pagination({ meta, onPageChange }: PaginationProps) {
  if (!meta || meta.total === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAECF0] bg-white px-5 py-3 text-xs text-[#667085]">
      <div className="tabular-nums">
        Showing <span className="font-semibold text-[#101828]">{meta.from ?? 0}</span>–
        <span className="font-semibold text-[#101828]">{meta.to ?? 0}</span> of{' '}
        <span className="font-semibold text-[#101828]">{meta.total}</span>
      </div>

      {meta.last_page > 1 && (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={meta.current_page <= 1}
            onClick={() => onPageChange(meta.current_page - 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1.5 font-medium text-[#344054] transition hover:bg-[#F9FAFB] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Prev
          </button>
          <span className="px-2 font-medium text-[#344054] tabular-nums">
            Page {meta.current_page} / {meta.last_page}
          </span>
          <button
            type="button"
            disabled={meta.current_page >= meta.last_page}
            onClick={() => onPageChange(meta.current_page + 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1.5 font-medium text-[#344054] transition hover:bg-[#F9FAFB] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
