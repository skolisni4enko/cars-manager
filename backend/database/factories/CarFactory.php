<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\CarSize;
use App\Enums\FuelType;
use App\Models\Car;
use App\Models\Dealer;
use App\Models\Manufacturer;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Car> */
class CarFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'manufacturer_id' => Manufacturer::factory(),
            'dealer_id' => Dealer::factory(),
            'model' => ucfirst(fake()->word()).' '.fake()->bothify('?#0'),
            'size' => fake()->randomElement(CarSize::cases()),
            'color' => fake()->randomElement([
                'Black',
                'White',
                'Silver',
                'Blue',
                'Red',
                'Gray',
                'Green',
            ]),
            'fuel' => fake()->randomElement(FuelType::cases()),
        ];
    }
}
