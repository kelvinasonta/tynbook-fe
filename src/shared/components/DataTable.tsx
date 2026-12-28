import type { ReactNode } from 'react';
import type { PaginationMeta } from '@shared/types';
import { PageLoader } from '@shared/components/PageLoader';
import { Pagination } from '@shared/components/Pagination';

export interface DataTableColumn<T> {
  key: string;
  header: ReactNode;
  align?: 'left' | 'right';
  headerClassName?: string;
  cellClassName?: string;
  cell: (row: T) => ReactNode;
}

interface DataTableProps<T> {
  ariaLabel: string;
  columns: Array<DataTableColumn<T>>;
  rows: T[];
  rowKey: (row: T) => string | number;
  loading?: boolean;
  loadingLabel?: string;
  emptyState: ReactNode;
  onRowClick?: (row: T) => void;
  rowClassName?: (row: T) => string;
  meta?: PaginationMeta | null;
  onPageChange?: (page: number) => void;
  className?: string;
}

export function DataTable<T>({
  ariaLabel,
  columns,
  rows,
  rowKey,
  loading = false,
  loadingLabel = 'Loading records...',
  emptyState,
  onRowClick,
  rowClassName,
  meta,
  onPageChange,
  className = '',
}: DataTableProps<T>) {
  return (
    <div className={`min-w-0 overflow-hidden bg-white ${className}`.trim()}>
      <div tabIndex={0} role="region" aria-label={ariaLabel} className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E5EAE7] bg-[#F9FAFB] text-xs font-medium text-[#52635A]">
            <tr>
              {columns.map((col, idx) => {
                const edgePad = idx === 0 || idx === columns.length - 1 ? 'px-4' : 'px-3';
                const alignClass = col.align === 'right' ? 'text-right' : '';
                return (
                  <th
                    key={col.key}
                    className={`whitespace-nowrap ${edgePad} py-3 font-medium ${alignClass} ${col.headerClassName ?? ''}`.trim()}
                  >
                    {col.header}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5EAE7]/70">
            {loading ? (
              <tr>
                <td colSpan={columns.length}>
                  <PageLoader label={loadingLabel} minHeightClass="min-h-[220px] py-12" />
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length}>{emptyState}</td>
              </tr>
            ) : (
              rows.map((row) => {
                const extraRowClass = rowClassName ? rowClassName(row) : 'hover:bg-[#F8FAF9]';
                return (
                  <tr
                    key={rowKey(row)}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={`${onRowClick ? 'cursor-pointer' : ''} transition ${extraRowClass}`.trim()}
                  >
                    {columns.map((col, cIdx) => {
                      const edgePad = cIdx === 0 || cIdx === columns.length - 1 ? 'px-4' : 'px-3';
                      const alignClass = col.align === 'right' ? 'text-right' : '';
                      return (
                        <td
                          key={col.key}
                          className={`${edgePad} py-3 ${alignClass} ${col.cellClassName ?? ''}`.trim()}
                        >
                          {col.cell(row)}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      {meta && onPageChange && <Pagination meta={meta} onPageChange={onPageChange} />}
    </div>
  );
}
