export const MAX_RANGE_VALUE = 1_000_000;

export function readRawParamValues(params: URLSearchParams, key: string): string[] {
  const direct = params.getAll(key);
  const bracketed = params.getAll(`${key}[]`);
  return [...direct, ...bracketed]
    .flatMap((entry) => entry.split(','))
    .map((entry) => entry.trim())
    .filter((entry) => entry !== '');
}

export function parsePositiveIntArray(params: URLSearchParams, key: string): number[] {
  const seen = new Set<number>();
  for (const raw of readRawParamValues(params, key)) {
    if (/^\d+$/.test(raw)) {
      const parsed = Number(raw);
      if (Number.isSafeInteger(parsed) && parsed >= 1) {
        seen.add(parsed);
      }
    }
  }
  return Array.from(seen);
}

export function parseEnumArray<T extends string>(
  params: URLSearchParams,
  key: string,
  allowed: Set<T>,
): T[] {
  const seen = new Set<T>();
  for (const raw of readRawParamValues(params, key)) {
    if (allowed.has(raw as T)) {
      seen.add(raw as T);
    }
  }
  return Array.from(seen);
}

export function parseStringArray(
  params: URLSearchParams,
  key: string,
  maxLength: number,
): string[] {
  const seen = new Set<string>();
  for (const raw of readRawParamValues(params, key)) {
    const trimmed = raw.slice(0, maxLength);
    if (trimmed !== '') {
      seen.add(trimmed);
    }
  }
  return Array.from(seen);
}

export function parseNonNegativeInt(
  value: string | null,
  max = MAX_RANGE_VALUE,
): number | undefined {
  if (!value || !/^\d+$/.test(value)) {
    return undefined;
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 0) {
    return undefined;
  }
  return Math.min(parsed, max);
}

export function parsePositiveInt(value: string | null, fallback: number, max?: number): number {
  if (!value || !/^\d+$/.test(value)) {
    return fallback;
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    return fallback;
  }
  if (max !== undefined && parsed > max) {
    return max;
  }
  return parsed;
}

export function buildSearchParams(
  filters: Record<string, unknown>,
  defaults: Record<string, unknown> = {},
): URLSearchParams {
  const next = new URLSearchParams();

  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === null || value === '') {
      continue;
    }

    if (Array.isArray(value)) {
      for (const item of value) {
        if (item !== undefined && item !== null && item !== '') {
          next.append(key, String(item));
        }
      }
      continue;
    }

    if (key in defaults && value === defaults[key]) {
      continue;
    }

    next.set(key, String(value));
  }

  return next;
}
