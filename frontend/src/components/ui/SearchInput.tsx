import { Search, X } from 'lucide-react';

export interface SearchInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onClear: () => void;
  placeholder: string;
}

export function SearchInput({ id, value, onChange, onClear, placeholder }: SearchInputProps) {
  return (
    <div className="flex-1 lg:max-w-md">
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-slate-600">
        Search
      </label>
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <input
          id={id}
          type="text"
          value={value}
          maxLength={255}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className="h-9 w-full rounded-lg border border-slate-300 bg-white pr-8 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
        />
        {value ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={onClear}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
