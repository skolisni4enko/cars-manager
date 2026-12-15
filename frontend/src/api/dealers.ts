import { apiClient } from './client';
import type {
  ApiItemResponse,
  Dealer,
  DealerFilters,
  DealerPayload,
  PaginatedResponse,
} from '../types/models';

export async function getDealers(
  filters?: DealerFilters,
  signal?: AbortSignal,
): Promise<PaginatedResponse<Dealer>> {
  const { data } = await apiClient.get<PaginatedResponse<Dealer>>('/dealers', {
    params: filters,
    signal,
  });

  return data;
}

export async function createDealer(payload: DealerPayload): Promise<Dealer> {
  const { data } = await apiClient.post<ApiItemResponse<Dealer>>('/dealers', payload);

  return data.data;
}

export async function updateDealer(id: number, payload: DealerPayload): Promise<Dealer> {
  const { data } = await apiClient.put<ApiItemResponse<Dealer>>(`/dealers/${id}`, payload);

  return data.data;
}

export async function deleteDealer(id: number): Promise<void> {
  await apiClient.delete(`/dealers/${id}`);
}
