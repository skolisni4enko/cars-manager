import { useMemo } from 'react';
import { RotateCcw } from 'lucide-react';
import { FilterChips, type FilterChip } from '../../components/ui/FilterChips';
import { MultiSelectFilter, type MultiSelectOption } from '../../components/ui/MultiSelectFilter';
import { SearchInput } from '../../components/ui/SearchInput';
import { CAR_SIZE_OPTIONS, FUEL_TYPE_OPTIONS } from '../../constants/cars';
import { useDebouncedField } from '../../hooks/useDebounce';
import type { CarFilters, CarSize, FilterMetadata, FuelType } from '../../types/models';

export interface CarFiltersBarProps {
  filters: CarFilters;
  onFiltersChange: (patch: Partial<CarFilters>, replace?: boolean) => void;
  onResetFilters: () => void;
  metadata?: FilterMetadata;
  isMetadataLoading?: boolean;
  totalCount?: number;
  isFetching?: boolean;
}

export function CarFiltersBar({
  filters,
  onFiltersChange,
  onResetFilters,
  metadata,
  isMetadataLoading = false,
  totalCount,
  isFetching = false,
}: CarFiltersBarProps) {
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

  const manufacturerOptions = useMemo<MultiSelectOption<number>[]>(
    () => (metadata?.manufacturers ?? []).map((item) => ({ value: item.id, label: item.name })),
    [metadata?.manufacturers],
  );

  const dealerOptions = useMemo<MultiSelectOption<number>[]>(
    () =>
      (metadata?.dealers ?? []).map((item) => ({
        value: item.id,
        label: item.name,
        description: `${item.city}, ${item.country}`,
      })),
    [metadata?.dealers],
  );

  const sizeOptions = metadata?.sizes.length ? metadata.sizes : CAR_SIZE_OPTIONS;
  const fuelOptions = metadata?.fuels.length ? metadata.fuels : FUEL_TYPE_OPTIONS;
  const colorOptions = useMemo<MultiSelectOption<string>[]>(
    () => (metadata?.colors ?? []).map((color) => ({ value: color, label: color })),
    [metadata?.colors],
  );
  const countryOptions = useMemo<MultiSelectOption<string>[]>(
    () => (metadata?.countries ?? []).map((country) => ({ value: country, label: country })),
    [metadata?.countries],
  );
  const cityOptions = useMemo<MultiSelectOption<string>[]>(
    () => (metadata?.cities ?? []).map((city) => ({ value: city, label: city })),
    [metadata?.cities],
  );

  const activeChips = useMemo<FilterChip[]>(() => {
    const manufacturerMap = new Map(manufacturerOptions.map((item) => [item.value, item.label]));
    const dealerMap = new Map(dealerOptions.map((item) => [item.value, item.label]));
    const sizeMap = new Map(sizeOptions.map((item) => [item.value, item.label]));
    const fuelMap = new Map(fuelOptions.map((item) => [item.value, item.label]));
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

    const pushArrayChips = <T extends string | number>(
      key: keyof CarFilters,
      prefix: string,
      items: T[] | undefined,
      format: (item: T) => string,
    ) => {
      for (const item of items ?? []) {
        chips.push({
          key: `${String(key)}:${item}`,
          label: `${prefix}: ${format(item)}`,
          onRemove: () => onFiltersChange({ [key]: (items ?? []).filter((entry) => entry !== item) }),
        });
      }
    };

    pushArrayChips('manufacturer_id', 'Manufacturer', filters.manufacturer_id, (id) => manufacturerMap.get(id) ?? `#${id}`);
    pushArrayChips('dealer_id', 'Dealer', filters.dealer_id, (id) => dealerMap.get(id) ?? `#${id}`);
    pushArrayChips('size', 'Size', filters.size, (size) => sizeMap.get(size) ?? size);
    pushArrayChips('color', 'Color', filters.color, (color) => color);
    pushArrayChips('fuel', 'Fuel', filters.fuel, (fuel) => fuelMap.get(fuel) ?? fuel);
    pushArrayChips('country', 'Country', filters.country, (country) => country);
    pushArrayChips('city', 'City', filters.city, (city) => city);

    return chips;
  }, [dealerOptions, filters, fuelOptions, manufacturerOptions, onFiltersChange, setSearchInput, sizeOptions]);

  const hasActiveFilters = activeChips.length > 0 || searchInput.trim() !== '';

  const handleReset = () => {
    setSearchInput('');
    onResetFilters();
  };

  return (
    <section
      aria-label="Car filters"
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <SearchInput
          id="car-search-input"
          value={searchInput}
          onChange={setSearchInput}
          onClear={() => {
            setSearchInput('');
            if (filters.search) onFiltersChange({ search: undefined });
          }}
          placeholder="Search model, color, manufacturer, or dealer..."
        />

        <div className="flex flex-wrap items-center justify-between gap-3 lg:justify-end">
          <div className="text-sm text-slate-600">
            {totalCount !== undefined ? (
              <span>
                <span className="font-semibold text-slate-900">{totalCount}</span>{' '}
                {totalCount === 1 ? 'car' : 'cars'} found
              </span>
            ) : (
              <span className="text-slate-400">Loading count…</span>
            )}
            {isFetching ? <span className="ml-2 text-xs text-indigo-600">Updating…</span> : null}
          </div>

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset filters
            </button>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        <MultiSelectFilter<number>
          label="Manufacturer"
          options={manufacturerOptions}
          selected={filters.manufacturer_id ?? []}
          onChange={(next) => onFiltersChange({ manufacturer_id: next })}
          disabled={isMetadataLoading && manufacturerOptions.length === 0}
          placeholder="Manufacturers"
        />
        <MultiSelectFilter<number>
          label="Dealer"
          options={dealerOptions}
          selected={filters.dealer_id ?? []}
          onChange={(next) => onFiltersChange({ dealer_id: next })}
          disabled={isMetadataLoading && dealerOptions.length === 0}
          placeholder="Dealers"
        />
        <MultiSelectFilter<CarSize>
          label="Size"
          options={sizeOptions}
          selected={filters.size ?? []}
          onChange={(next) => onFiltersChange({ size: next })}
          placeholder="Sizes"
        />
        <MultiSelectFilter<string>
          label="Color"
          options={colorOptions}
          selected={filters.color ?? []}
          onChange={(next) => onFiltersChange({ color: next })}
          disabled={isMetadataLoading && colorOptions.length === 0}
          placeholder="Colors"
        />
        <MultiSelectFilter<FuelType>
          label="Fuel"
          options={fuelOptions}
          selected={filters.fuel ?? []}
          onChange={(next) => onFiltersChange({ fuel: next })}
          placeholder="Fuels"
        />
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
      </div>

      <FilterChips chips={activeChips} />
    </section>
  );
}
