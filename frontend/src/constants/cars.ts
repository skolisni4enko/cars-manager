import type { CarSize, FilterOption, FuelType } from '../types/models';

export const CAR_SIZE_OPTIONS: FilterOption<CarSize>[] = [
  { value: 'compact', label: 'Compact' },
  { value: 'sedan', label: 'Sedan' },
  { value: 'suv', label: 'SUV' },
  { value: 'truck', label: 'Truck' },
  { value: 'van', label: 'Van' },
];

export const FUEL_TYPE_OPTIONS: FilterOption<FuelType>[] = [
  { value: 'petrol', label: 'Petrol' },
  { value: 'diesel', label: 'Diesel' },
  { value: 'electric', label: 'Electric' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'lpg', label: 'LPG' },
];

export const CAR_SIZE_SET = new Set<CarSize>(CAR_SIZE_OPTIONS.map((item) => item.value));
export const FUEL_TYPE_SET = new Set<FuelType>(FUEL_TYPE_OPTIONS.map((item) => item.value));
