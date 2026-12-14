import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationBarProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  pageSizeOptions?: number[];
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  itemLabel?: string;
}

export const PaginationBar = ({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  pageSizeOptions = [10, 20, 50],
  onPageChange,
  onPageSizeChange,
  itemLabel = 'registros',
}: PaginationBarProps) => {
  if (totalItems === 0) return null;

  const safePage = Math.min(Math.max(1, currentPage), Math.max(1, totalPages));
  const startItem = (safePage - 1) * pageSize + 1;
  const endItem = Math.min(safePage * pageSize, totalItems);

  const visiblePages = Array.from({ length: totalPages }, (_, idx) => idx + 1).filter(
    (page) =>
      page === 1 || page === totalPages || Math.abs(page - safePage) <= 1,
  );

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 sm:px-5 py-3 text-xs shadow-xs">
      <div className="flex flex-wrap items-center gap-3 text-[var(--color-text-muted)] font-medium">
        <span>
          Mostrando <strong className="text-[var(--color-text)]">{startItem}–{endItem}</strong> de{' '}
          <strong className="text-[var(--color-text)]">{totalItems}</strong> {itemLabel}
        </span>

        {onPageSizeChange && (
          <div className="flex items-center gap-1.5">
            <span>Por página:</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              aria-label="Elementos por página"
              className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-2 py-1 text-xs font-semibold text-[var(--color-text)] focus:border-[#e74c3c] focus:outline-none cursor-pointer"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => onPageChange(Math.max(1, safePage - 1))}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 min-h-[36px] font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer transition-colors"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Anterior</span>
          </button>

          {visiblePages.map((page, index, arr) => {
            const prevPage = arr[index - 1];
            const showEllipsis = prevPage && page - prevPage > 1;
            return (
              <React.Fragment key={page}>
                {showEllipsis && (
                  <span className="px-1 text-[var(--color-text-muted)]">…</span>
                )}
                <button
                  type="button"
                  onClick={() => onPageChange(page)}
                  aria-current={page === safePage ? 'page' : undefined}
                  className={`h-9 min-w-[36px] rounded-lg px-2 font-bold transition-all cursor-pointer ${
                    page === safePage
                      ? 'bg-[#e74c3c] text-white shadow-xs shadow-[#e74c3c]/25'
                      : 'border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]'
                  }`}
                >
                  {page}
                </button>
              </React.Fragment>
            );
          })}

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 min-h-[36px] font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer transition-colors"
          >
            <span className="hidden sm:inline">Siguiente</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};

export default PaginationBar;
