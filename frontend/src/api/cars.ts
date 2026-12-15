import { apiClient } from './client';
import type {
  ApiItemResponse,
  Car,
  CarFilters,
  CarPayload,
  PaginatedResponse,
} from '../types/models';

export async function getCars(
  filters?: CarFilters,
  signal?: AbortSignal,
): Promise<PaginatedResponse<Car>> {
  const { data } = await apiClient.get<PaginatedResponse<Car>>('/cars', {
    params: filters,
    signal,
  });

  return data;
}

export async function createCar(payload: CarPayload): Promise<Car> {
  const { data } = await apiClient.post<ApiItemResponse<Car>>('/cars', payload);

  return data.data;
}

export async function updateCar(id: number, payload: CarPayload): Promise<Car> {
  const { data } = await apiClient.put<ApiItemResponse<Car>>(`/cars/${id}`, payload);

  return data.data;
}

export async function deleteCar(id: number): Promise<void> {
  await apiClient.delete(`/cars/${id}`);
}
