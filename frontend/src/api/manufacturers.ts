import { apiClient } from './client';
import type {
  ApiItemResponse,
  Manufacturer,
  ManufacturerFilters,
  ManufacturerPayload,
  PaginatedResponse,
} from '../types/models';

export async function getManufacturers(
  filters?: ManufacturerFilters,
  signal?: AbortSignal,
): Promise<PaginatedResponse<Manufacturer>> {
  const { data } = await apiClient.get<PaginatedResponse<Manufacturer>>('/manufacturers', {
    params: filters,
    signal,
  });

  return data;
}

export async function getManufacturer(id: number, signal?: AbortSignal): Promise<Manufacturer> {
  const { data } = await apiClient.get<ApiItemResponse<Manufacturer>>(`/manufacturers/${id}`, {
    signal,
  });

  return data.data;
}

export async function createManufacturer(payload: ManufacturerPayload): Promise<Manufacturer> {
  const { data } = await apiClient.post<ApiItemResponse<Manufacturer>>('/manufacturers', payload);

  return data.data;
}

export async function updateManufacturer(
  id: number,
  payload: ManufacturerPayload,
): Promise<Manufacturer> {
  const { data } = await apiClient.put<ApiItemResponse<Manufacturer>>(
    `/manufacturers/${id}`,
    payload,
  );

  return data.data;
}

export async function deleteManufacturer(id: number): Promise<void> {
  await apiClient.delete(`/manufacturers/${id}`);
}
