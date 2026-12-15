import { apiClient } from './client';
import type { ApiItemResponse, FilterMetadata } from '../types/models';

export async function getFilterMetadata(signal?: AbortSignal): Promise<FilterMetadata> {
  const { data } = await apiClient.get<ApiItemResponse<FilterMetadata>>('/filters/meta', {
    signal,
  });

  return data.data;
}
