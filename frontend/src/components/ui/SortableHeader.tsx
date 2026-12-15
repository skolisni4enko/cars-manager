import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import type { SortDirection } from '../../types/models';

export interface SortButtonProps<TCol extends string> {
  label: string;
  column: TCol;
  activeSortBy: TCol;
  activeSortDir: SortDirection;
  onSort: (column: TCol) => void;
}

export function SortButton<TCol extends string>({
  label,
  column,
  activeSortBy,
  activeSortDir,
  onSort,
}: SortButtonProps<TCol>) {
  const isActive = activeSortBy === column;

  return (
    <button
      type="button"
      onClick={() => onSort(column)}
      className={`inline-flex items-center gap-1 rounded px-1 py-0.5 text-xs font-semibold tracking-wider uppercase transition-colors hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
        isActive ? 'text-indigo-700' : 'text-slate-600'
      }`}
    >
      <span>{label}</span>
      {isActive ? (
        activeSortDir === 'asc' ? (
          <ArrowUp className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
        ) : (
          <ArrowDown className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
        )
      ) : (
        <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
      )}
    </button>
  );
}

export function SortableHeader<TCol extends string>(props: SortButtonProps<TCol>) {
  return (
    <th scope="col" className="px-4 py-3 text-left">
      <SortButton {...props} />
    </th>
  );
}
