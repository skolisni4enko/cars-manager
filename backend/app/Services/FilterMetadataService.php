<?php

namespace App\Services;

use App\Enums\CarSize;
use App\Enums\FuelType;
use App\Models\Car;
use App\Models\Dealer;
use App\Models\Manufacturer;

class FilterMetadataService
{
    /**
     * @return array{
     *     manufacturers: list<array{id: int, name: string}>,
     *     dealers: list<array{id: int, name: string, city: string, country: string}>,
     *     sizes: list<array{value: string, label: string}>,
     *     fuels: list<array{value: string, label: string}>,
     *     colors: list<string>,
     *     countries: list<string>,
     *     cities: list<string>
     * }
     */
    public function getMetadata(): array
    {
        $manufacturers = Manufacturer::query()
            ->select(['id', 'name'])
            ->orderBy('name')
            ->orderBy('id')
            ->get()
            ->map(fn (Manufacturer $m): array => [
                'id' => $m->id,
                'name' => $m->name,
            ])
            ->values()
            ->all();

        $dealers = Dealer::query()
            ->select(['id', 'name', 'city', 'country'])
            ->orderBy('name')
            ->orderBy('id')
            ->get()
            ->map(fn (Dealer $d): array => [
                'id' => $d->id,
                'name' => $d->name,
                'city' => $d->city,
                'country' => $d->country,
            ])
            ->values()
            ->all();

        return [
            'manufacturers' => $manufacturers,
            'dealers' => $dealers,
            'sizes' => CarSize::options(),
            'fuels' => FuelType::options(),
            'colors' => $this->distinctNonEmptyValues(Car::class, 'color'),
            'countries' => $this->distinctNonEmptyValues(Dealer::class, 'country'),
            'cities' => $this->distinctNonEmptyValues(Dealer::class, 'city'),
        ];
    }

    /**
     * @param  class-string<Car|Dealer>  $modelClass
     * @return list<string>
     */
    private function distinctNonEmptyValues(string $modelClass, string $column): array
    {
        return $modelClass::query()
            ->whereNotNull($column)
            ->where($column, '!=', '')
            ->distinct()
            ->orderBy($column)
            ->pluck($column)
            ->values()
            ->all();
    }
}
