import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PaginationMeta } from '../../types/models';

export interface PaginationProps {
  meta: PaginationMeta;
  onPageChange: (page: number) => void;
  perPageOptions?: number[];
  onPerPageChange?: (perPage: number) => void;
  isFetching?: boolean;
  className?: string;
}

type PageToken = number | 'ellipsis-left' | 'ellipsis-right';

function buildPageTokens(currentPage: number, lastPage: number): PageToken[] {
  if (lastPage <= 7) {
    return Array.from({ length: lastPage }, (_, index) => index + 1);
  }

  const tokens: PageToken[] = [1];
  const windowStart = Math.max(2, currentPage - 1);
  const windowEnd = Math.min(lastPage - 1, currentPage + 1);

  if (windowStart > 2) {
    tokens.push('ellipsis-left');
  }

  for (let page = windowStart; page <= windowEnd; page += 1) {
    tokens.push(page);
  }

  if (windowEnd < lastPage - 1) {
    tokens.push('ellipsis-right');
  }

  tokens.push(lastPage);

  return tokens;
}

export function Pagination({
  meta,
  onPageChange,
  perPageOptions = [10, 15, 25, 50],
  onPerPageChange,
  isFetching = false,
  className = '',
}: PaginationProps) {
  const { current_page, last_page, total, from, to, per_page } = meta;
  const tokens = buildPageTokens(current_page, Math.max(1, last_page));

  return (
    <div
      className={`flex flex-col gap-3 border-t border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 ${className}`.trim()}
    >
      <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
        <span>
          {total === 0 ? (
            'No results'
          ) : (
            <>
              Showing <span className="font-medium text-slate-900">{from ?? 0}</span>–
              <span className="font-medium text-slate-900">{to ?? 0}</span> of{' '}
              <span className="font-medium text-slate-900">{total}</span>
            </>
          )}
        </span>

        {onPerPageChange ? (
          <label className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <span>Rows:</span>
            <select
              value={per_page}
              disabled={isFetching}
              onChange={(event) => onPerPageChange(Number(event.target.value))}
              className="h-8 rounded-md border border-slate-300 bg-white px-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none disabled:opacity-50"
            >
              {perPageOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>

      {last_page > 1 ? (
        <nav aria-label="Pagination" className="flex items-center gap-1">
          <button
            type="button"
            disabled={current_page <= 1 || isFetching}
            onClick={() => onPageChange(current_page - 1)}
            aria-label="Previous page"
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Prev</span>
          </button>

          <div className="hidden items-center gap-1 sm:flex">
            {tokens.map((token) => {
              if (typeof token !== 'number') {
                return (
                  <span
                    key={token}
                    aria-hidden="true"
                    className="inline-flex h-8 w-8 items-center justify-center text-xs text-slate-400"
                  >
                    …
                  </span>
                );
              }

              const isActive = token === current_page;

              return (
                <button
                  key={token}
                  type="button"
                  disabled={isFetching}
                  onClick={() => onPageChange(token)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {token}
                </button>
              );
            })}
          </div>

          <span className="px-2 text-xs font-medium text-slate-600 sm:hidden">
            Page {current_page} / {last_page}
          </span>

          <button
            type="button"
            disabled={current_page >= last_page || isFetching}
            onClick={() => onPageChange(current_page + 1)}
            aria-label="Next page"
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </nav>
      ) : null}
    </div>
  );
}
