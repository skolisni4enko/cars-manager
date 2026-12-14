<?php

namespace App\Services;

use App\Models\Car;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

class CarService
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): Car
    {
        return DB::transaction(function () use ($data): Car {
            $car = Car::query()->create(Arr::only($data, [
                'manufacturer_id',
                'dealer_id',
                'model',
                'size',
                'color',
                'fuel',
            ]));

            // Keep dealer_manufacturer consistent whenever a car is assigned to a dealer.
            DB::table('dealer_manufacturer')->insertOrIgnore([
                'dealer_id' => $car->dealer_id,
                'manufacturer_id' => $car->manufacturer_id,
            ]);

            return $car->load(['manufacturer', 'dealer']);
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(Car $car, array $data): Car
    {
        return DB::transaction(function () use ($car, $data): Car {
            $car->update(Arr::only($data, [
                'manufacturer_id',
                'dealer_id',
                'model',
                'size',
                'color',
                'fuel',
            ]));

            DB::table('dealer_manufacturer')->insertOrIgnore([
                'dealer_id' => $car->dealer_id,
                'manufacturer_id' => $car->manufacturer_id,
            ]);

            // Drop previously cached relations so manufacturer/dealer reflect the updated FKs.
            return $car->unsetRelations()->load(['manufacturer', 'dealer']);
        });
    }
}
