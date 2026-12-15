import { useMemo, useState } from 'react';
import { Check, Search, X } from 'lucide-react';

export interface RelationOption {
  id: number;
  label: string;
  sublabel?: string;
}

export interface RelationPickerProps {
  label: string;
  options: RelationOption[];
  selectedIds: number[];
  onChange: (nextIds: number[]) => void;
  placeholder: string;
  emptyText: string;
  disabled?: boolean;
  error?: string;
}

export function RelationPicker({
  label,
  options,
  selectedIds,
  onChange,
  placeholder,
  emptyText,
  disabled = false,
  error,
}: RelationPickerProps) {
  const [search, setSearch] = useState('');

  const filteredOptions = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) {
      return options;
    }
    return options.filter(
      (item) =>
        item.label.toLowerCase().includes(query) ||
        (item.sublabel?.toLowerCase().includes(query) ?? false),
    );
  }, [options, search]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const toggle = (id: number) => {
    onChange(
      selectedSet.has(id)
        ? selectedIds.filter((item) => item !== id)
        : [...selectedIds, id],
    );
  };

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-700">
          {label} ({selectedIds.length} selected)
        </span>
        {selectedIds.length > 0 ? (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange([])}
            className="text-xs font-medium text-indigo-600 hover:text-indigo-700 disabled:opacity-50"
          >
            Clear all
          </button>
        ) : null}
      </div>

      <div
        className={`overflow-hidden rounded-lg border ${
          error ? 'border-rose-400' : 'border-slate-300'
        }`}
      >
        <div className="border-b border-slate-200 bg-slate-50 p-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={placeholder}
              className="h-8 w-full rounded-md border border-slate-200 bg-white pr-7 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear filter"
                className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>

        <div className="max-h-48 overflow-y-auto p-1.5">
          {filteredOptions.length === 0 ? (
            <p className="px-3 py-4 text-center text-xs text-slate-500">{emptyText}</p>
          ) : (
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {filteredOptions.map((option) => {
                const isSelected = selectedSet.has(option.id);
                return (
                  <button
                    key={option.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => toggle(option.id)}
                    aria-pressed={isSelected}
                    className={`flex items-start gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition-colors disabled:opacity-50 ${
                      isSelected
                        ? 'bg-indigo-50 text-indigo-900'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {isSelected ? <Check className="h-3 w-3" aria-hidden="true" /> : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{option.label}</span>
                      {option.sublabel ? (
                        <span className="block truncate text-[11px] text-slate-500">
                          {option.sublabel}
                        </span>
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {error ? <p className="mt-1 text-xs text-rose-600">{error}</p> : null}
    </div>
  );
}
