<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\Dealer;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Dealer> */
class DealerFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'name' => fake()->company().' Motors',
            'city' => fake()->city(),
            'country' => fake()->randomElement([
                'Ukraine',
                'Germany',
                'Poland',
                'United Kingdom',
                'France',
            ]),
            'employees_count' => fake()->numberBetween(10, 250),
        ];
    }
}
