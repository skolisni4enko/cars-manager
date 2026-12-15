import { useCallback, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Building2, Car } from 'lucide-react';
import { extractErrorMessage } from '../../api/client';
import { deleteDealer, getDealers } from '../../api/dealers';
import { getFilterMetadata } from '../../api/filters';
import { Badge } from '../../components/ui/Badge';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import {
  EmptyTableRow,
  ErrorAlert,
  PageHeader,
  RowActions,
  TableSkeletonRows,
} from '../../components/ui/ListStates';
import { Pagination } from '../../components/ui/Pagination';
import { SortableHeader, SortButton } from '../../components/ui/SortableHeader';
import { useToast } from '../../hooks/useToast';
import {
  invalidateCatalogQueries,
  toggleSortDirection,
  useClampPage,
  useUrlFilters,
} from '../../hooks/useUrlFilters';
import {
  parseNonNegativeInt,
  parsePositiveInt,
  parsePositiveIntArray,
  parseStringArray,
} from '../../utils/urlParams';
import { DealerFiltersBar } from './DealerFiltersBar';
import { DealerFormModal } from './DealerFormModal';
import type { Dealer, DealerFilters, DealerSortBy, SortDirection } from '../../types/models';

const DEALER_DEFAULTS: Partial<DealerFilters> = {
  sort_by: 'name',
  sort_dir: 'asc',
  per_page: 15,
  page: 1,
};

const VALID_SORT_COLUMNS = new Set<DealerSortBy>([
  'id',
  'name',
  'city',
  'country',
  'employees_count',
  'cars_count',
  'created_at',
]);

function parseDealersParams(params: URLSearchParams): DealerFilters {
  const search = params.get('search')?.trim().slice(0, 255) ?? '';
  const rawSortBy = params.get('sort_by');
  const sort_by =
    rawSortBy && VALID_SORT_COLUMNS.has(rawSortBy as DealerSortBy) ? (rawSortBy as DealerSortBy) : 'name';
  const sort_dir: SortDirection = params.get('sort_dir') === 'desc' ? 'desc' : 'asc';

  const country = parseStringArray(params, 'country', 100);
  const city = parseStringArray(params, 'city', 100);
  const manufacturer_id = parsePositiveIntArray(params, 'manufacturer_id');

  const min_employees = parseNonNegativeInt(params.get('min_employees'));
  let max_employees = parseNonNegativeInt(params.get('max_employees'));
  if (min_employees !== undefined && max_employees !== undefined && max_employees < min_employees) {
    max_employees = undefined;
  }

  const min_cars = parseNonNegativeInt(params.get('min_cars'));
  let max_cars = parseNonNegativeInt(params.get('max_cars'));
  if (min_cars !== undefined && max_cars !== undefined && max_cars < min_cars) {
    max_cars = undefined;
  }

  return {
    search: search || undefined,
    country: country.length ? country : undefined,
    city: city.length ? city : undefined,
    manufacturer_id: manufacturer_id.length ? manufacturer_id : undefined,
    min_employees,
    max_employees,
    min_cars,
    max_cars,
    sort_by,
    sort_dir,
    per_page: parsePositiveInt(params.get('per_page'), 15, 100),
    page: parsePositiveInt(params.get('page'), 1),
  };
}

export function AllDealersPage() {
  const { filters, commit, patchFilters, setPage, setPerPage } = useUrlFilters<DealerFilters>({
    parse: parseDealersParams,
    defaults: DEALER_DEFAULTS,
  });

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingDealer, setEditingDealer] = useState<Dealer | null>(null);
  const [deletingDealer, setDeletingDealer] = useState<Dealer | null>(null);

  const queryClient = useQueryClient();
  const toast = useToast();

  const metadataQuery = useQuery({
    queryKey: ['filters-meta'],
    queryFn: ({ signal }) => getFilterMetadata(signal),
    staleTime: 60_000,
  });

  const dealersQuery = useQuery({
    queryKey: ['dealers', filters],
    queryFn: ({ signal }) => getDealers(filters, signal),
    placeholderData: keepPreviousData,
  });

  useClampPage(dealersQuery.data?.meta, dealersQuery.isPlaceholderData, filters.page ?? 1, setPage);

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteDealer(id),
    onSuccess: async () => {
      const deletedName = deletingDealer?.name;
      const itemsOnPage = dealersQuery.data?.data.length ?? 0;
      const currentPage = filters.page ?? 1;
      setDeletingDealer(null);

      if (itemsOnPage === 1 && currentPage > 1) {
        setPage(currentPage - 1, true);
      }

      await invalidateCatalogQueries(queryClient);
      toast.success(
        'Dealer deleted',
        deletedName ? `"${deletedName}" and its inventory were removed.` : 'Dealer was deleted.',
      );
    },
    onError: (error) => {
      toast.error('Delete failed', extractErrorMessage(error, 'Unable to delete the selected dealer.'));
    },
  });

  const handleSort = useCallback(
    (column: DealerSortBy) => {
      const nextDir = toggleSortDirection(
        column,
        filters.sort_by ?? 'name',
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

  const dealers = dealersQuery.data?.data ?? [];
  const paginationMeta = dealersQuery.data?.meta;
  const activeSortBy = filters.sort_by ?? 'name';
  const activeSortDir = filters.sort_dir ?? 'asc';
  const hasAnyFilter = Boolean(
    filters.search ||
      filters.country?.length ||
      filters.city?.length ||
      filters.manufacturer_id?.length ||
      filters.min_employees !== undefined ||
      filters.max_employees !== undefined ||
      filters.min_cars !== undefined ||
      filters.max_cars !== undefined,
  );
  const deletingCarsCount = deletingDealer?.cars_count ?? 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="All Dealers"
        description="Explore and manage dealerships, manufacturer partnerships, staff headcount, and cars."
        actionLabel="Add Dealer"
        onAction={() => {
          setEditingDealer(null);
          setIsFormOpen(true);
        }}
      />

      <DealerFiltersBar
        filters={filters}
        onFiltersChange={patchFilters}
        onResetFilters={handleResetFilters}
        metadata={metadataQuery.data}
        isMetadataLoading={metadataQuery.isPending}
        totalCount={paginationMeta?.total}
        isFetching={dealersQuery.isFetching && !dealersQuery.isPending}
      />

      {dealersQuery.isError ? (
        <ErrorAlert
          title="Failed to load dealers"
          message={extractErrorMessage(dealersQuery.error, 'Unable to fetch dealers directory.')}
          onRetry={() => void dealersQuery.refetch()}
        />
      ) : null}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <SortableHeader label="Name" column="name" activeSortBy={activeSortBy} activeSortDir={activeSortDir} onSort={handleSort} />
                <th scope="col" className="px-4 py-3 text-left">
                  <div className="flex items-center gap-2">
                    <SortButton label="Location (City)" column="city" activeSortBy={activeSortBy} activeSortDir={activeSortDir} onSort={handleSort} />
                    <span className="text-slate-300">/</span>
                    <SortButton label="Country" column="country" activeSortBy={activeSortBy} activeSortDir={activeSortDir} onSort={handleSort} />
                  </div>
                </th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-semibold tracking-wider text-slate-600 uppercase">Manufacturers</th>
                <SortableHeader label="Amount of Cars" column="cars_count" activeSortBy={activeSortBy} activeSortDir={activeSortDir} onSort={handleSort} />
                <SortableHeader label="Employees" column="employees_count" activeSortBy={activeSortBy} activeSortDir={activeSortDir} onSort={handleSort} />
                <th scope="col" className="px-4 py-3 text-right text-xs font-semibold tracking-wider text-slate-600 uppercase">Actions</th>
              </tr>
            </thead>

            <tbody className={`divide-y divide-slate-200 bg-white transition-opacity ${dealersQuery.isFetching && !dealersQuery.isPending ? 'opacity-70' : 'opacity-100'}`}>
              {dealersQuery.isPending ? (
                <TableSkeletonRows columns={6} />
              ) : dealers.length === 0 ? (
                <EmptyTableRow
                  colSpan={6}
                  icon={<Building2 className="h-5 w-5" aria-hidden="true" />}
                  title={hasAnyFilter ? 'No dealers match your filters' : 'No dealers found'}
                  description={
                    hasAnyFilter
                      ? 'Try adjusting or clearing one or more active filters.'
                      : 'Add your first dealer to build the directory.'
                  }
                  actionLabel={hasAnyFilter ? 'Reset filters' : 'Add Dealer'}
                  showPlusIcon={!hasAnyFilter}
                  onAction={
                    hasAnyFilter
                      ? handleResetFilters
                      : () => {
                          setEditingDealer(null);
                          setIsFormOpen(true);
                        }
                  }
                />
              ) : (
                dealers.map((dealer) => {
                  const manufacturers = dealer.manufacturers ?? [];
                  const visibleManufacturers = manufacturers.slice(0, 4);
                  const hiddenCount = manufacturers.length - visibleManufacturers.length;
                  const carsCount = dealer.cars_count ?? 0;

                  return (
                    <tr key={dealer.id} className="transition-colors hover:bg-slate-50">
                      <td className="px-4 py-3.5 text-sm font-semibold text-slate-900">{dealer.name}</td>
                      <td className="px-4 py-3.5 text-sm text-slate-700">
                        <span className="font-medium text-slate-900">{dealer.city}</span>
                        <span className="text-slate-500">, {dealer.country}</span>
                      </td>
                      <td className="px-4 py-3.5 text-sm">
                        {manufacturers.length === 0 ? (
                          <span className="text-xs text-slate-400">No brands linked</span>
                        ) : (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {visibleManufacturers.map((manufacturer) => (
                              <Badge key={manufacturer.id} variant="slate">{manufacturer.name}</Badge>
                            ))}
                            {hiddenCount > 0 ? <Badge variant="indigo">+{hiddenCount} more</Badge> : null}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-sm">
                        <Link
                          to={`/cars?dealer_id=${dealer.id}`}
                          className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200 transition-colors hover:bg-indigo-100"
                          title={`View cars at ${dealer.name}`}
                        >
                          <Car className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{carsCount}</span>
                        </Link>
                      </td>
                      <td className="px-4 py-3.5 text-sm font-medium text-slate-700">
                        {dealer.employees_count.toLocaleString()}
                      </td>
                      <td className="px-4 py-3.5 text-right text-sm">
                        <RowActions
                          itemLabel={dealer.name}
                          onEdit={() => {
                            setEditingDealer(dealer);
                            setIsFormOpen(true);
                          }}
                          onDelete={() => setDeletingDealer(dealer)}
                        />
                      </td>
                    </tr>
                  );
                })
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
            isFetching={dealersQuery.isFetching}
          />
        ) : null}
      </div>

      <DealerFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingDealer(null);
        }}
        dealer={editingDealer}
        metadata={metadataQuery.data}
      />

      <ConfirmDialog
        isOpen={deletingDealer !== null}
        onClose={() => {
          if (!deleteMutation.isPending) setDeletingDealer(null);
        }}
        onConfirm={() => {
          if (deletingDealer) deleteMutation.mutate(deletingDealer.id);
        }}
        title="Delete dealer"
        message={
          deletingDealer
            ? `Are you sure you want to delete "${deletingDealer.name}" (${deletingDealer.city}, ${deletingDealer.country})?`
            : ''
        }
        affectedCount={deletingCarsCount}
        affectedLabel={deletingCarsCount === 1 ? 'car' : 'cars'}
        details={`Deleting this dealer removes its manufacturer links and permanently deletes ${deletingCarsCount} ${deletingCarsCount === 1 ? 'car' : 'cars'} from inventory.`}
        confirmLabel="Delete dealer"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
