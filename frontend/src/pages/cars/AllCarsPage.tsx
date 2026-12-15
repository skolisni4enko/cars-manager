import { useCallback, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Car as CarIcon } from 'lucide-react';
import { deleteCar, getCars } from '../../api/cars';
import { extractErrorMessage } from '../../api/client';
import { getFilterMetadata } from '../../api/filters';
import { Badge, type BadgeVariant } from '../../components/ui/Badge';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import {
  EmptyTableRow,
  ErrorAlert,
  PageHeader,
  RowActions,
  TableSkeletonRows,
} from '../../components/ui/ListStates';
import { Pagination } from '../../components/ui/Pagination';
import { SortableHeader } from '../../components/ui/SortableHeader';
import { CAR_SIZE_SET, FUEL_TYPE_SET } from '../../constants/cars';
import { useToast } from '../../hooks/useToast';
import {
  invalidateCatalogQueries,
  toggleSortDirection,
  useClampPage,
  useUrlFilters,
} from '../../hooks/useUrlFilters';
import {
  parseEnumArray,
  parsePositiveInt,
  parsePositiveIntArray,
  parseStringArray,
} from '../../utils/urlParams';
import { CarFiltersBar } from './CarFiltersBar';
import { CarFormModal } from './CarFormModal';
import type { Car, CarFilters, CarSize, CarSortBy, FuelType, SortDirection } from '../../types/models';

const CAR_DEFAULTS: Partial<CarFilters> = {
  sort_by: 'id',
  sort_dir: 'asc',
  per_page: 15,
  page: 1,
};

const VALID_SORT_COLUMNS = new Set<CarSortBy>([
  'id',
  'model',
  'size',
  'color',
  'fuel',
  'created_at',
]);

const FUEL_BADGE_VARIANT: Record<FuelType, BadgeVariant> = {
  electric: 'emerald',
  hybrid: 'sky',
  petrol: 'indigo',
  diesel: 'slate',
  lpg: 'amber',
};

const SIZE_BADGE_VARIANT: Record<CarSize, BadgeVariant> = {
  compact: 'slate',
  sedan: 'indigo',
  suv: 'sky',
  truck: 'amber',
  van: 'emerald',
};

function parseCarsParams(params: URLSearchParams): CarFilters {
  const search = params.get('search')?.trim().slice(0, 255) ?? '';
  const rawSortBy = params.get('sort_by');
  const sort_by =
    rawSortBy && VALID_SORT_COLUMNS.has(rawSortBy as CarSortBy) ? (rawSortBy as CarSortBy) : 'id';
  const sort_dir: SortDirection = params.get('sort_dir') === 'desc' ? 'desc' : 'asc';

  const manufacturer_id = parsePositiveIntArray(params, 'manufacturer_id');
  const dealer_id = parsePositiveIntArray(params, 'dealer_id');
  const size = parseEnumArray(params, 'size', CAR_SIZE_SET);
  const color = parseStringArray(params, 'color', 50);
  const fuel = parseEnumArray(params, 'fuel', FUEL_TYPE_SET);
  const country = parseStringArray(params, 'country', 100);
  const city = parseStringArray(params, 'city', 100);

  return {
    search: search || undefined,
    manufacturer_id: manufacturer_id.length ? manufacturer_id : undefined,
    dealer_id: dealer_id.length ? dealer_id : undefined,
    size: size.length ? size : undefined,
    color: color.length ? color : undefined,
    fuel: fuel.length ? fuel : undefined,
    country: country.length ? country : undefined,
    city: city.length ? city : undefined,
    sort_by,
    sort_dir,
    per_page: parsePositiveInt(params.get('per_page'), 15, 100),
    page: parsePositiveInt(params.get('page'), 1),
  };
}

export function AllCarsPage() {
  const { filters, commit, patchFilters, setPage, setPerPage } = useUrlFilters<CarFilters>({
    parse: parseCarsParams,
    defaults: CAR_DEFAULTS,
  });

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCar, setEditingCar] = useState<Car | null>(null);
  const [deletingCar, setDeletingCar] = useState<Car | null>(null);

  const queryClient = useQueryClient();
  const toast = useToast();

  const metadataQuery = useQuery({
    queryKey: ['filters-meta'],
    queryFn: ({ signal }) => getFilterMetadata(signal),
    staleTime: 60_000,
  });

  const carsQuery = useQuery({
    queryKey: ['cars', filters],
    queryFn: ({ signal }) => getCars(filters, signal),
    placeholderData: keepPreviousData,
  });

  useClampPage(carsQuery.data?.meta, carsQuery.isPlaceholderData, filters.page ?? 1, setPage);

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteCar(id),
    onSuccess: async () => {
      const deletedModel = deletingCar?.model;
      const itemsOnPage = carsQuery.data?.data.length ?? 0;
      const currentPage = filters.page ?? 1;
      setDeletingCar(null);

      if (itemsOnPage === 1 && currentPage > 1) {
        setPage(currentPage - 1, true);
      }

      await invalidateCatalogQueries(queryClient);
      toast.success(
        'Car deleted',
        deletedModel ? `"${deletedModel}" was permanently deleted.` : 'Car was deleted.',
      );
    },
    onError: (error) => {
      toast.error('Delete failed', extractErrorMessage(error, 'Unable to delete the selected car.'));
    },
  });

  const handleSort = useCallback(
    (column: CarSortBy) => {
      const nextDir = toggleSortDirection(
        column,
        filters.sort_by ?? 'id',
        filters.sort_dir ?? 'asc',
      );
      patchFilters({ sort_by: column, sort_dir: nextDir });
    },
    [filters.sort_by, filters.sort_dir, patchFilters],
  );

  const handleResetFilters = useCallback(() => {
    commit({
      sort_by: filters.sort_by,
      sort_dir: filters.sort_dir,
      per_page: filters.per_page,
      page: 1,
    });
  }, [commit, filters.per_page, filters.sort_by, filters.sort_dir]);

  const cars = carsQuery.data?.data ?? [];
  const paginationMeta = carsQuery.data?.meta;
  const activeSortBy = filters.sort_by ?? 'id';
  const activeSortDir = filters.sort_dir ?? 'asc';
  const hasAnyFilter = Boolean(
    filters.search ||
      filters.manufacturer_id?.length ||
      filters.dealer_id?.length ||
      filters.size?.length ||
      filters.color?.length ||
      filters.fuel?.length ||
      filters.country?.length ||
      filters.city?.length,
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="All Cars"
        description="Browse, filter, and manage car inventory across dealers and manufacturers."
        actionLabel="Add Car"
        onAction={() => {
          setEditingCar(null);
          setIsFormOpen(true);
        }}
      />

      <CarFiltersBar
        filters={filters}
        onFiltersChange={patchFilters}
        onResetFilters={handleResetFilters}
        metadata={metadataQuery.data}
        isMetadataLoading={metadataQuery.isPending}
        totalCount={paginationMeta?.total}
        isFetching={carsQuery.isFetching && !carsQuery.isPending}
      />

      {carsQuery.isError ? (
        <ErrorAlert
          title="Failed to load cars"
          message={extractErrorMessage(carsQuery.error, 'Unable to fetch car inventory.')}
          onRetry={() => void carsQuery.refetch()}
        />
      ) : null}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <SortableHeader label="Model" column="model" activeSortBy={activeSortBy} activeSortDir={activeSortDir} onSort={handleSort} />
                <th scope="col" className="px-4 py-3 text-left text-xs font-semibold tracking-wider text-slate-600 uppercase">Manufacturer</th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-semibold tracking-wider text-slate-600 uppercase">Dealer</th>
                <SortableHeader label="Size" column="size" activeSortBy={activeSortBy} activeSortDir={activeSortDir} onSort={handleSort} />
                <SortableHeader label="Color" column="color" activeSortBy={activeSortBy} activeSortDir={activeSortDir} onSort={handleSort} />
                <SortableHeader label="Fuel" column="fuel" activeSortBy={activeSortBy} activeSortDir={activeSortDir} onSort={handleSort} />
                <th scope="col" className="px-4 py-3 text-right text-xs font-semibold tracking-wider text-slate-600 uppercase">Actions</th>
              </tr>
            </thead>

            <tbody className={`divide-y divide-slate-200 bg-white transition-opacity ${carsQuery.isFetching && !carsQuery.isPending ? 'opacity-70' : 'opacity-100'}`}>
              {carsQuery.isPending ? (
                <TableSkeletonRows columns={7} />
              ) : cars.length === 0 ? (
                <EmptyTableRow
                  colSpan={7}
                  icon={<CarIcon className="h-5 w-5" aria-hidden="true" />}
                  title={hasAnyFilter ? 'No cars match your filters' : 'No cars found'}
                  description={
                    hasAnyFilter
                      ? 'Try adjusting or clearing one or more active filters.'
                      : 'Add your first car to populate the inventory.'
                  }
                  actionLabel={hasAnyFilter ? 'Reset filters' : 'Add Car'}
                  showPlusIcon={!hasAnyFilter}
                  onAction={
                    hasAnyFilter
                      ? handleResetFilters
                      : () => {
                          setEditingCar(null);
                          setIsFormOpen(true);
                        }
                  }
                />
              ) : (
                cars.map((car) => (
                  <tr key={car.id} className="transition-colors hover:bg-slate-50">
                    <td className="px-4 py-3.5 text-sm font-semibold text-slate-900">{car.model}</td>
                    <td className="px-4 py-3.5 text-sm text-slate-700">
                      <span className="block font-medium text-slate-900">{car.manufacturer?.name ?? `#${car.manufacturer_id}`}</span>
                      {car.manufacturer?.country ? <span className="block text-xs text-slate-500">{car.manufacturer.country}</span> : null}
                    </td>
                    <td className="px-4 py-3.5 text-sm text-slate-700">
                      <span className="block font-medium text-slate-900">{car.dealer?.name ?? `#${car.dealer_id}`}</span>
                      {car.dealer ? <span className="block text-xs text-slate-500">{car.dealer.city}, {car.dealer.country}</span> : null}
                    </td>
                    <td className="px-4 py-3.5 text-sm"><Badge variant={SIZE_BADGE_VARIANT[car.size]}>{car.size_label}</Badge></td>
                    <td className="px-4 py-3.5 text-sm text-slate-700">{car.color}</td>
                    <td className="px-4 py-3.5 text-sm"><Badge variant={FUEL_BADGE_VARIANT[car.fuel]}>{car.fuel_label}</Badge></td>
                    <td className="px-4 py-3.5 text-right text-sm">
                      <RowActions
                        itemLabel={car.model}
                        onEdit={() => {
                          setEditingCar(car);
                          setIsFormOpen(true);
                        }}
                        onDelete={() => setDeletingCar(car)}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {paginationMeta ? (
          <Pagination
            meta={paginationMeta}
            onPageChange={setPage}
            perPageOptions={[10, 15, 25, 50]}
            onPerPageChange={setPerPage}
            isFetching={carsQuery.isFetching}
          />
        ) : null}
      </div>

      <CarFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingCar(null);
        }}
        car={editingCar}
        metadata={metadataQuery.data}
      />

      <ConfirmDialog
        isOpen={deletingCar !== null}
        onClose={() => {
          if (!deleteMutation.isPending) setDeletingCar(null);
        }}
        onConfirm={() => {
          if (deletingCar) deleteMutation.mutate(deletingCar.id);
        }}
        title="Delete car"
        message={deletingCar ? `Are you sure you want to delete "${deletingCar.model}" (${deletingCar.color})?` : ''}
        details="This permanently removes the car from the dealer's inventory and cannot be undone."
        confirmLabel="Delete car"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
