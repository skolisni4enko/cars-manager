export type CarSize = 'compact' | 'sedan' | 'suv' | 'truck' | 'van';

export type FuelType = 'petrol' | 'diesel' | 'electric' | 'hybrid' | 'lpg';

export type SortDirection = 'asc' | 'desc';

export type CarSortBy = 'id' | 'model' | 'size' | 'color' | 'fuel' | 'created_at';

export type DealerSortBy =
  | 'id'
  | 'name'
  | 'city'
  | 'country'
  | 'employees_count'
  | 'cars_count'
  | 'created_at';

export interface ManufacturerSummary {
  id: number;
  name: string;
  country: string | null;
}

export interface DealerSummary {
  id: number;
  name: string;
  city: string;
  country: string;
}

export interface Manufacturer {
  id: number;
  name: string;
  country: string | null;
  dealers_count?: number;
  cars_count?: number;
  dealers?: DealerSummary[];
  created_at: string | null;
  updated_at: string | null;
}

export interface Dealer {
  id: number;
  name: string;
  city: string;
  country: string;
  employees_count: number;
  cars_count?: number;
  manufacturers?: ManufacturerSummary[];
  created_at: string | null;
  updated_at: string | null;
}

export interface Car {
  id: number;
  model: string;
  size: CarSize;
  size_label: string;
  color: string;
  fuel: FuelType;
  fuel_label: string;
  manufacturer_id: number;
  dealer_id: number;
  manufacturer?: ManufacturerSummary | null;
  dealer?: DealerSummary | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface FilterOption<T extends string = string> {
  value: T;
  label: string;
}

export interface FilterManufacturerOption {
  id: number;
  name: string;
}

export interface FilterMetadata {
  manufacturers: FilterManufacturerOption[];
  dealers: DealerSummary[];
  sizes: FilterOption<CarSize>[];
  fuels: FilterOption<FuelType>[];
  colors: string[];
  countries: string[];
  cities: string[];
}

export interface PaginationLinks {
  first: string | null;
  last: string | null;
  prev: string | null;
  next: string | null;
}

export interface PaginationMetaLink {
  url: string | null;
  label: string;
  active: boolean;
}

export interface PaginationMeta {
  current_page: number;
  from: number | null;
  last_page: number;
  links: PaginationMetaLink[];
  path: string;
  per_page: number;
  to: number | null;
  total: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  links: PaginationLinks;
  meta: PaginationMeta;
}

export interface ApiItemResponse<T> {
  data: T;
}

export interface ValidationErrorPayload {
  message: string;
  errors?: Record<string, string[]>;
}

export interface ManufacturerFilters {
  search?: string;
  per_page?: number;
  page?: number;
}

export interface DealerFilters {
  search?: string;
  country?: string[];
  city?: string[];
  manufacturer_id?: number[];
  min_employees?: number;
  max_employees?: number;
  min_cars?: number;
  max_cars?: number;
  sort_by?: DealerSortBy;
  sort_dir?: SortDirection;
  per_page?: number;
  page?: number;
}

export interface CarFilters {
  search?: string;
  manufacturer_id?: number[];
  dealer_id?: number[];
  size?: CarSize[];
  color?: string[];
  fuel?: FuelType[];
  country?: string[];
  city?: string[];
  sort_by?: CarSortBy;
  sort_dir?: SortDirection;
  per_page?: number;
  page?: number;
}

export interface ManufacturerPayload {
  name: string;
  country?: string | null;
  dealer_ids?: number[] | null;
}

export interface DealerPayload {
  name: string;
  city: string;
  country: string;
  employees_count: number;
  manufacturer_ids?: number[] | null;
}

export interface CarPayload {
  manufacturer_id: number;
  dealer_id: number;
  model: string;
  size: CarSize;
  color: string;
  fuel: FuelType;
}
