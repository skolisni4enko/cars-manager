import { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { FilterChips, type FilterChip } from '../../components/ui/FilterChips';
import { MultiSelectFilter, type MultiSelectOption } from '../../components/ui/MultiSelectFilter';
import { SearchInput } from '../../components/ui/SearchInput';
import { useDebouncedField } from '../../hooks/useDebounce';
import { parseNonNegativeInt } from '../../utils/urlParams';
import type { DealerFilters, FilterMetadata } from '../../types/models';

export interface DealerFiltersBarProps {
  filters: DealerFilters;
  onFiltersChange: (patch: Partial<DealerFilters>, replace?: boolean) => void;
  onResetFilters: () => void;
  metadata?: FilterMetadata;
  isMetadataLoading?: boolean;
  totalCount?: number;
  isFetching?: boolean;
}

function NumericRangeFilter({
  label,
  minLabel,
  maxLabel,
  minValue,
  maxValue,
  onCommit,
  onDraftChange,
}: {
  label: string;
  minLabel: string;
  maxLabel: string;
  minValue?: number;
  maxValue?: number;
  onCommit: (min?: number, max?: number) => void;
  onDraftChange?: (hasText: boolean) => void;
}) {
  const externalMin = minValue !== undefined ? String(minValue) : '';
  const externalMax = maxValue !== undefined ? String(maxValue) : '';
  const [minDraft, setMinDraft] = useState<string | null>(null);
  const [maxDraft, setMaxDraft] = useState<string | null>(null);
  const [prevExternal, setPrevExternal] = useState({ min: externalMin, max: externalMax });
  const timerRef = useRef<number | undefined>(undefined);
  const onCommitRef = useRef(onCommit);

  if (externalMin !== prevExternal.min || externalMax !== prevExternal.max) {
    setPrevExternal({ min: externalMin, max: externalMax });
    setMinDraft(null);
    setMaxDraft(null);
  }

  useEffect(() => {
    onCommitRef.current = onCommit;
  }, [onCommit]);

  useEffect(() => {
    window.clearTimeout(timerRef.current);
    onDraftChange?.(externalMin !== '' || externalMax !== '');
    return () => window.clearTimeout(timerRef.current);
  }, [externalMin, externalMax, onDraftChange]);

  const minText = minDraft ?? externalMin;
  const maxText = maxDraft ?? externalMax;
  const parsedMin = parseNonNegativeInt(minText.trim());
  const parsedMax = parseNonNegativeInt(maxText.trim());
  const hasRangeError = parsedMin !== undefined && parsedMax !== undefined && parsedMin > parsedMax;

  const scheduleCommit = (nextMinText: string, nextMaxText: string) => {
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      const nextMin = parseNonNegativeInt(nextMinText.trim());
      const nextMax = parseNonNegativeInt(nextMaxText.trim());
      if (nextMin !== undefined && nextMax !== undefined && nextMin > nextMax) {
        return;
      }
      onCommitRef.current(nextMin, nextMax);
    }, 300);
  };

  const fieldClasses = `h-9 w-full rounded-lg border px-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none ${
    hasRangeError
      ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500'
      : 'border-slate-300 bg-white focus:border-indigo-500'
  }`;

  return (
    <div>
      <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
      <div className="grid grid-cols-2 gap-1.5">
        <input
          type="number"
          min={0}
          max={1000000}
          inputMode="numeric"
          aria-label={minLabel}
          value={minText}
          onChange={(e) => {
            setMinDraft(e.target.value);
            onDraftChange?.(e.target.value.trim() !== '' || maxText.trim() !== '');
            scheduleCommit(e.target.value, maxText);
          }}
          placeholder="Min"
          className={fieldClasses}
        />
        <input
          type="number"
          min={0}
          max={1000000}
          inputMode="numeric"
          aria-label={maxLabel}
          value={maxText}
          onChange={(e) => {
            setMaxDraft(e.target.value);
            onDraftChange?.(minText.trim() !== '' || e.target.value.trim() !== '');
            scheduleCommit(minText, e.target.value);
          }}
          placeholder="Max"
          className={fieldClasses}
        />
      </div>
      {hasRangeError ? <p className="mt-1 text-[11px] text-rose-600">Min cannot exceed max</p> : null}
    </div>
  );
}

export function DealerFiltersBar({
  filters,
  onFiltersChange,
  onResetFilters,
  metadata,
  isMetadataLoading = false,
  totalCount,
  isFetching = false,
}: DealerFiltersBarProps) {
  const [resetKey, setResetKey] = useState(0);
  const [hasEmployeesDraft, setHasEmployeesDraft] = useState(false);
  const [hasCarsDraft, setHasCarsDraft] = useState(false);
  const [searchInput, setSearchInput] = useDebouncedField(
    filters.search ?? '',
    (next) => {
      const trimmed = next.trim();
      const normalized = trimmed !== '' ? trimmed : undefined;
      if (normalized !== filters.search) {
        onFiltersChange({ search: normalized }, true);
      }
    },
  );

  const countryOptions = useMemo<MultiSelectOption<string>[]>(
    () => (metadata?.countries ?? []).map((country) => ({ value: country, label: country })),
    [metadata?.countries],
  );
  const cityOptions = useMemo<MultiSelectOption<string>[]>(
    () => (metadata?.cities ?? []).map((city) => ({ value: city, label: city })),
    [metadata?.cities],
  );
  const manufacturerOptions = useMemo<MultiSelectOption<number>[]>(
    () => (metadata?.manufacturers ?? []).map((item) => ({ value: item.id, label: item.name })),
    [metadata?.manufacturers],
  );

  const activeChips = useMemo<FilterChip[]>(() => {
    const manufacturerMap = new Map(manufacturerOptions.map((item) => [item.value, item.label]));
    const chips: FilterChip[] = [];

    if (filters.search) {
      chips.push({
        key: `search:${filters.search}`,
        label: `Search: "${filters.search}"`,
        onRemove: () => {
          setSearchInput('');
          onFiltersChange({ search: undefined });
        },
      });
    }

    for (const country of filters.country ?? []) {
      chips.push({
        key: `country:${country}`,
        label: `Country: ${country}`,
        onRemove: () => onFiltersChange({ country: (filters.country ?? []).filter((item) => item !== country) }),
      });
    }
    for (const city of filters.city ?? []) {
      chips.push({
        key: `city:${city}`,
        label: `City: ${city}`,
        onRemove: () => onFiltersChange({ city: (filters.city ?? []).filter((item) => item !== city) }),
      });
    }
    for (const id of filters.manufacturer_id ?? []) {
      chips.push({
        key: `manufacturer:${id}`,
        label: `Manufacturer: ${manufacturerMap.get(id) ?? `#${id}`}`,
        onRemove: () =>
          onFiltersChange({ manufacturer_id: (filters.manufacturer_id ?? []).filter((item) => item !== id) }),
      });
    }

    if (filters.min_employees !== undefined) {
      chips.push({
        key: `min_employees:${filters.min_employees}`,
        label: `Employees ≥ ${filters.min_employees}`,
        onRemove: () => onFiltersChange({ min_employees: undefined }),
      });
    }
    if (filters.max_employees !== undefined) {
      chips.push({
        key: `max_employees:${filters.max_employees}`,
        label: `Employees ≤ ${filters.max_employees}`,
        onRemove: () => onFiltersChange({ max_employees: undefined }),
      });
    }
    if (filters.min_cars !== undefined) {
      chips.push({
        key: `min_cars:${filters.min_cars}`,
        label: `Cars ≥ ${filters.min_cars}`,
        onRemove: () => onFiltersChange({ min_cars: undefined }),
      });
    }
    if (filters.max_cars !== undefined) {
      chips.push({
        key: `max_cars:${filters.max_cars}`,
        label: `Cars ≤ ${filters.max_cars}`,
        onRemove: () => onFiltersChange({ max_cars: undefined }),
      });
    }

    return chips;
  }, [filters, manufacturerOptions, onFiltersChange, setSearchInput]);

  const hasActiveFilters =
    activeChips.length > 0 || searchInput.trim() !== '' || hasEmployeesDraft || hasCarsDraft;

  return (
    <section
      aria-label="Dealer filters"
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <SearchInput
          id="dealer-search-input"
          value={searchInput}
          onChange={setSearchInput}
          onClear={() => {
            setSearchInput('');
            if (filters.search) onFiltersChange({ search: undefined });
          }}
          placeholder="Search dealer name, city, or country..."
        />

        <div className="flex flex-wrap items-center justify-between gap-3 lg:justify-end">
          <div className="text-sm text-slate-600">
            {totalCount !== undefined ? (
              <span>
                <span className="font-semibold text-slate-900">{totalCount}</span>{' '}
                {totalCount === 1 ? 'dealer' : 'dealers'} found
              </span>
            ) : (
              <span className="text-slate-400">Loading count…</span>
            )}
            {isFetching ? <span className="ml-2 text-xs text-indigo-600">Updating…</span> : null}
          </div>

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setHasEmployeesDraft(false);
                setHasCarsDraft(false);
                setResetKey((k) => k + 1);
                onResetFilters();
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset filters
            </button>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <MultiSelectFilter<string>
          label="Country"
          options={countryOptions}
          selected={filters.country ?? []}
          onChange={(next) => onFiltersChange({ country: next })}
          disabled={isMetadataLoading && countryOptions.length === 0}
          placeholder="Countries"
        />
        <MultiSelectFilter<string>
          label="City"
          options={cityOptions}
          selected={filters.city ?? []}
          onChange={(next) => onFiltersChange({ city: next })}
          disabled={isMetadataLoading && cityOptions.length === 0}
          placeholder="Cities"
        />
        <MultiSelectFilter<number>
          label="Manufacturer"
          options={manufacturerOptions}
          selected={filters.manufacturer_id ?? []}
          onChange={(next) => onFiltersChange({ manufacturer_id: next })}
          disabled={isMetadataLoading && manufacturerOptions.length === 0}
          placeholder="Manufacturers"
        />

        <NumericRangeFilter
          key={`employees-${resetKey}`}
          label="Employees"
          minLabel="Minimum employees"
          maxLabel="Maximum employees"
          minValue={filters.min_employees}
          maxValue={filters.max_employees}
          onDraftChange={setHasEmployeesDraft}
          onCommit={(min, max) => {
            if (min !== filters.min_employees || max !== filters.max_employees) {
              onFiltersChange({ min_employees: min, max_employees: max }, true);
            }
          }}
        />

        <NumericRangeFilter
          key={`cars-${resetKey}`}
          label="Amount of cars"
          minLabel="Minimum cars"
          maxLabel="Maximum cars"
          minValue={filters.min_cars}
          maxValue={filters.max_cars}
          onDraftChange={setHasCarsDraft}
          onCommit={(min, max) => {
            if (min !== filters.min_cars || max !== filters.max_cars) {
              onFiltersChange({ min_cars: min, max_cars: max }, true);
            }
          }}
        />
      </div>

      <FilterChips chips={activeChips} />
    </section>
  );
}
