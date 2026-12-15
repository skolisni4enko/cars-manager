import axios from 'axios';
import type { ValidationErrorPayload } from '../types/models';

/**
 * Serialize query parameters using Laravel-compatible bracket arrays (`size[]=suv&size[]=sedan`),
 * omitting undefined, null, and empty values.
 */
export function serializeQueryParams(params: Record<string, unknown>): string {
  const parts: string[] = [];

  for (const [key, rawValue] of Object.entries(params)) {
    if (
      rawValue === undefined ||
      rawValue === null ||
      rawValue === '' ||
      (typeof rawValue === 'number' && !Number.isFinite(rawValue))
    ) {
      continue;
    }

    const encodedKey = encodeURIComponent(key);

    if (Array.isArray(rawValue)) {
      for (const item of rawValue) {
        if (
          item !== undefined &&
          item !== null &&
          item !== '' &&
          !(typeof item === 'number' && !Number.isFinite(item))
        ) {
          parts.push(`${encodedKey}[]=${encodeURIComponent(String(item))}`);
        }
      }
      continue;
    }

    if (typeof rawValue === 'boolean') {
      parts.push(`${encodedKey}=${rawValue ? '1' : '0'}`);
      continue;
    }

    parts.push(`${encodedKey}=${encodeURIComponent(String(rawValue))}`);
  }

  return parts.join('&');
}

export const apiClient = axios.create({
  baseURL: '/api/v1',
  timeout: 15_000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
  paramsSerializer: {
    serialize: serializeQueryParams,
  },
});

/**
 * Extract Laravel 422 field validation messages from an Axios error.
 */
export function extractValidationErrors(error: unknown): Record<string, string[]> {
  if (!axios.isAxiosError<ValidationErrorPayload>(error) || error.response?.status !== 422) {
    return {};
  }

  const rawErrors = error.response.data?.errors;
  if (!rawErrors || typeof rawErrors !== 'object') {
    return {};
  }

  const normalized: Record<string, string[]> = {};
  for (const [field, messages] of Object.entries(rawErrors)) {
    if (Array.isArray(messages)) {
      const filtered = messages.filter((msg): msg is string => typeof msg === 'string');
      if (filtered.length > 0) {
        normalized[field] = filtered;
      }
    }
  }

  return normalized;
}

/**
 * Extract a user-safe error message without exposing 5xx internals.
 */
export function extractErrorMessage(error: unknown, fallback = 'Request failed.'): string {
  if (axios.isAxiosError<{ message?: unknown }>(error)) {
    const status = error.response?.status;
    const message = error.response?.data?.message;
    if (status !== undefined && status < 500 && typeof message === 'string' && message.trim() !== '') {
      return message;
    }
  }

  return fallback;
}
