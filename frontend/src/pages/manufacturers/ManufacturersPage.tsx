import { useCallback, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Building2, Car, Factory, RotateCcw } from 'lucide-react';
import { extractErrorMessage } from '../../api/client';
import { getFilterMetadata } from '../../api/filters';
import { deleteManufacturer, getManufacturers } from '../../api/manufacturers';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import {
  EmptyTableRow,
  ErrorAlert,
  PageHeader,
  RowActions,
  TableSkeletonRows,
} from '../../components/ui/ListStates';
import { Pagination } from '../../components/ui/Pagination';
import { SearchInput } from '../../components/ui/SearchInput';
import { useDebouncedField } from '../../hooks/useDebounce';
import { useToast } from '../../hooks/useToast';
import { invalidateCatalogQueries, useClampPage, useUrlFilters } from '../../hooks/useUrlFilters';
import { parsePositiveInt } from '../../utils/urlParams';
import { ManufacturerFormModal } from './ManufacturerFormModal';
import type { Manufacturer, ManufacturerFilters } from '../../types/models';

const MANUFACTURER_DEFAULTS: Partial<ManufacturerFilters> = {
  per_page: 15,
  page: 1,
};

function parseManufacturersParams(params: URLSearchParams): ManufacturerFilters {
  const search = params.get('search')?.trim().slice(0, 255) ?? '';

  return {
    search: search || undefined,
    per_page: parsePositiveInt(params.get('per_page'), 15, 100),
    page: parsePositiveInt(params.get('page'), 1),
  };
}

export function ManufacturersPage() {
  const { filters, commit, patchFilters, setPage, setPerPage } = useUrlFilters<ManufacturerFilters>({
    parse: parseManufacturersParams,
    defaults: MANUFACTURER_DEFAULTS,
  });

  const [searchInput, setSearchInput] = useDebouncedField(
    filters.search ?? '',
    (next) => {
      const trimmed = next.trim();
      const normalized = trimmed !== '' ? trimmed : undefined;
      if (normalized !== filters.search) {
        patchFilters({ search: normalized }, true);
      }
    },
  );

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingManufacturer, setEditingManufacturer] = useState<Manufacturer | null>(null);
  const [deletingManufacturer, setDeletingManufacturer] = useState<Manufacturer | null>(null);

  const queryClient = useQueryClient();
  const toast = useToast();

  const metadataQuery = useQuery({
    queryKey: ['filters-meta'],
    queryFn: ({ signal }) => getFilterMetadata(signal),
    staleTime: 60_000,
  });

  const manufacturersQuery = useQuery({
    queryKey: ['manufacturers', filters],
    queryFn: ({ signal }) => getManufacturers(filters, signal),
    placeholderData: keepPreviousData,
  });

  useClampPage(
    manufacturersQuery.data?.meta,
    manufacturersQuery.isPlaceholderData,
    filters.page ?? 1,
    setPage,
  );

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteManufacturer(id),
    onSuccess: async () => {
      const deletedName = deletingManufacturer?.name;
      const itemsOnPage = manufacturersQuery.data?.data.length ?? 0;
      const currentPage = filters.page ?? 1;
      setDeletingManufacturer(null);

      if (itemsOnPage === 1 && currentPage > 1) {
        setPage(currentPage - 1, true);
      }

      await invalidateCatalogQueries(queryClient);
      toast.success(
        'Manufacturer deleted',
        deletedName
          ? `"${deletedName}" and its dependent cars were deleted.`
          : 'Manufacturer was deleted.',
      );
    },
    onError: (error) => {
      toast.error(
        'Delete failed',
        extractErrorMessage(error, 'Unable to delete the selected manufacturer.'),
      );
    },
  });

  const handleResetSearch = useCallback(() => {
    setSearchInput('');
    commit({ per_page: filters.per_page, page: 1 });
  }, [commit, filters.per_page, setSearchInput]);

  const manufacturers = manufacturersQuery.data?.data ?? [];
  const paginationMeta = manufacturersQuery.data?.meta;
  const hasSearchFilter = Boolean(filters.search);
  const deletingCarsCount = deletingManufacturer?.cars_count ?? 0;
  const deletingDealersCount = deletingManufacturer?.dealers_count ?? 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Manufacturers"
        description="Manage car manufacturers, countries of origin, and dealership partnerships."
        actionLabel="Add Manufacturer"
        onAction={() => {
          setEditingManufacturer(null);
          setIsFormOpen(true);
        }}
      />

      <section
        aria-label="Manufacturer search"
        className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-end sm:justify-between sm:p-5"
      >
        <SearchInput
          id="manufacturer-search-input"
          value={searchInput}
          onChange={setSearchInput}
          onClear={handleResetSearch}
          placeholder="Search manufacturer name or country..."
        />

        <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
          <div className="text-sm text-slate-600">
            {paginationMeta ? (
              <span>
                <span className="font-semibold text-slate-900">{paginationMeta.total}</span>{' '}
                {paginationMeta.total === 1 ? 'manufacturer' : 'manufacturers'} found
              </span>
            ) : (
              <span className="text-slate-400">Loading count…</span>
            )}
            {manufacturersQuery.isFetching && !manufacturersQuery.isPending ? (
              <span className="ml-2 text-xs text-indigo-600">Updating…</span>
            ) : null}
          </div>

          {hasSearchFilter || searchInput.trim() !== '' ? (
            <button
              type="button"
              onClick={handleResetSearch}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset search
            </button>
          ) : null}
        </div>
      </section>

      {manufacturersQuery.isError ? (
        <ErrorAlert
          title="Failed to load manufacturers"
          message={extractErrorMessage(
            manufacturersQuery.error,
            'Unable to fetch manufacturers list.',
          )}
          onRetry={() => void manufacturersQuery.refetch()}
        />
      ) : null}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th scope="col" className="px-4 py-3 text-left text-xs font-semibold tracking-wider text-slate-600 uppercase">Name</th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-semibold tracking-wider text-slate-600 uppercase">Country</th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-semibold tracking-wider text-slate-600 uppercase">Dealers</th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-semibold tracking-wider text-slate-600 uppercase">Cars</th>
                <th scope="col" className="px-4 py-3 text-right text-xs font-semibold tracking-wider text-slate-600 uppercase">Actions</th>
              </tr>
            </thead>

            <tbody className={`divide-y divide-slate-200 bg-white transition-opacity ${manufacturersQuery.isFetching && !manufacturersQuery.isPending ? 'opacity-70' : 'opacity-100'}`}>
              {manufacturersQuery.isPending ? (
                <TableSkeletonRows columns={5} />
              ) : manufacturers.length === 0 ? (
                <EmptyTableRow
                  colSpan={5}
                  icon={<Factory className="h-5 w-5" aria-hidden="true" />}
                  title={hasSearchFilter ? 'No manufacturers match your search' : 'No manufacturers found'}
                  description={
                    hasSearchFilter
                      ? 'Try a different manufacturer name or country.'
                      : 'Add your first manufacturer to get started.'
                  }
                  actionLabel={hasSearchFilter ? 'Reset search' : 'Add Manufacturer'}
                  showPlusIcon={!hasSearchFilter}
                  onAction={
                    hasSearchFilter
                      ? handleResetSearch
                      : () => {
                          setEditingManufacturer(null);
                          setIsFormOpen(true);
                        }
                  }
                />
              ) : (
                manufacturers.map((manufacturer) => (
                  <tr key={manufacturer.id} className="transition-colors hover:bg-slate-50">
                    <td className="px-4 py-3.5 text-sm font-semibold text-slate-900">{manufacturer.name}</td>
                    <td className="px-4 py-3.5 text-sm text-slate-700">
                      {manufacturer.country ? manufacturer.country : <span className="text-slate-400">—</span>}
                    </td>
                    <td className="px-4 py-3.5 text-sm">
                      <Link
                        to={`/dealers?manufacturer_id=${manufacturer.id}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-200 transition-colors hover:bg-slate-200"
                        title={`View dealers carrying ${manufacturer.name}`}
                      >
                        <Building2 className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                        <span>{manufacturer.dealers_count ?? 0}</span>
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 text-sm">
                      <Link
                        to={`/cars?manufacturer_id=${manufacturer.id}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200 transition-colors hover:bg-indigo-100"
                        title={`View ${manufacturer.name} cars`}
                      >
                        <Car className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{manufacturer.cars_count ?? 0}</span>
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 text-right text-sm">
                      <RowActions
                        itemLabel={manufacturer.name}
                        onEdit={() => {
                          setEditingManufacturer(manufacturer);
                          setIsFormOpen(true);
                        }}
                        onDelete={() => setDeletingManufacturer(manufacturer)}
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
            isFetching={manufacturersQuery.isFetching}
          />
        ) : null}
      </div>

      <ManufacturerFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingManufacturer(null);
        }}
        manufacturer={editingManufacturer}
        metadata={metadataQuery.data}
      />

      <ConfirmDialog
        isOpen={deletingManufacturer !== null}
        onClose={() => {
          if (!deleteMutation.isPending) setDeletingManufacturer(null);
        }}
        onConfirm={() => {
          if (deletingManufacturer) deleteMutation.mutate(deletingManufacturer.id);
        }}
        title="Delete manufacturer"
        message={
          deletingManufacturer
            ? `Are you sure you want to delete "${deletingManufacturer.name}"${deletingManufacturer.country ? ` (${deletingManufacturer.country})` : ''}?`
            : ''
        }
        affectedCount={deletingCarsCount}
        affectedLabel={deletingCarsCount === 1 ? 'car' : 'cars'}
        details={`Deleting this manufacturer unlinks ${deletingDealersCount} ${deletingDealersCount === 1 ? 'dealer' : 'dealers'} and permanently cascade-deletes ${deletingCarsCount} ${deletingCarsCount === 1 ? 'car' : 'cars'}.`}
        confirmLabel="Delete manufacturer"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
