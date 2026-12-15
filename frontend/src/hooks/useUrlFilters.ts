import { useCallback, useEffect, useMemo } from 'react';
import type { QueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { buildSearchParams } from '../utils/urlParams';
import type { PaginationMeta, SortDirection } from '../types/models';

export interface BaseListFilters {
  page?: number;
  per_page?: number;
}

export interface UseUrlFiltersOptions<T extends BaseListFilters> {
  parse: (params: URLSearchParams) => T;
  defaults: Partial<T>;
}

export function useUrlFilters<T extends BaseListFilters>({
  parse,
  defaults,
}: UseUrlFiltersOptions<T>) {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = useMemo(() => parse(searchParams), [parse, searchParams]);

  const commit = useCallback(
    (next: T, replace = false) => {
      setSearchParams(
        buildSearchParams(next as Record<string, unknown>, defaults as Record<string, unknown>),
        { replace },
      );
    },
    [defaults, setSearchParams],
  );

  const patchFilters = useCallback(
    (patch: Partial<T>, replace = false) => {
      commit({ ...filters, ...patch, page: 1 }, replace);
    },
    [commit, filters],
  );

  const setPage = useCallback(
    (page: number, replace = false) => {
      commit({ ...filters, page }, replace);
    },
    [commit, filters],
  );

  const setPerPage = useCallback(
    (perPage: number) => {
      commit({ ...filters, per_page: perPage, page: 1 });
    },
    [commit, filters],
  );

  return {
    filters,
    commit,
    patchFilters,
    setPage,
    setPerPage,
  };
}

export function toggleSortDirection<TCol extends string>(
  column: TCol,
  currentBy: TCol,
  currentDir: SortDirection,
): SortDirection {
  return currentBy === column && currentDir === 'asc' ? 'desc' : 'asc';
}

export function useClampPage(
  meta: PaginationMeta | undefined,
  isPlaceholderData: boolean,
  currentPage: number,
  setPage: (page: number, replace?: boolean) => void,
) {
  useEffect(() => {
    if (meta && !isPlaceholderData && meta.last_page > 0 && currentPage > meta.last_page) {
      setPage(meta.last_page, true);
    }
  }, [currentPage, isPlaceholderData, meta, setPage]);
}

export async function invalidateCatalogQueries(queryClient: QueryClient): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['cars'] }),
    queryClient.invalidateQueries({ queryKey: ['dealers'] }),
    queryClient.invalidateQueries({ queryKey: ['manufacturers'] }),
    queryClient.invalidateQueries({ queryKey: ['manufacturer'] }),
    queryClient.invalidateQueries({ queryKey: ['filters-meta'] }),
  ]);
}
