<?php

namespace Tests\Feature\Api\V1;

use App\Enums\CarSize;
use App\Enums\FuelType;
use App\Models\Car;
use App\Models\Dealer;
use App\Models\Manufacturer;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FilterMetadataApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_filters_meta_returns_sorted_distinct_values(): void
    {
        $toyota = Manufacturer::factory()->create(['name' => 'Toyota']);
        $bmw = Manufacturer::factory()->create(['name' => 'BMW']);

        $berlinDealer = Dealer::factory()->create([
            'name' => 'Brandenburg Auto',
            'city' => 'Berlin',
            'country' => 'Germany',
        ]);
        $kyivDealer = Dealer::factory()->create([
            'name' => 'AutoHub Kyiv',
            'city' => 'Kyiv',
            'country' => 'Ukraine',
        ]);
        $secondKyivDealer = Dealer::factory()->create([
            'name' => 'Kyiv Drive',
            'city' => 'Kyiv',
            'country' => 'Ukraine',
        ]);

        Car::factory()->create([
            'manufacturer_id' => $toyota->id,
            'dealer_id' => $kyivDealer->id,
            'color' => 'White',
        ]);
        Car::factory()->create([
            'manufacturer_id' => $bmw->id,
            'dealer_id' => $berlinDealer->id,
            'color' => 'Black',
        ]);
        Car::factory()->create([
            'manufacturer_id' => $bmw->id,
            'dealer_id' => $secondKyivDealer->id,
            'color' => 'White',
        ]);

        $response = $this->getJson('/api/v1/filters/meta')->assertOk();

        $response->assertExactJson([
            'data' => [
                'manufacturers' => [
                    ['id' => $bmw->id, 'name' => 'BMW'],
                    ['id' => $toyota->id, 'name' => 'Toyota'],
                ],
                'dealers' => [
                    ['id' => $kyivDealer->id, 'name' => 'AutoHub Kyiv', 'city' => 'Kyiv', 'country' => 'Ukraine'],
                    ['id' => $berlinDealer->id, 'name' => 'Brandenburg Auto', 'city' => 'Berlin', 'country' => 'Germany'],
                    ['id' => $secondKyivDealer->id, 'name' => 'Kyiv Drive', 'city' => 'Kyiv', 'country' => 'Ukraine'],
                ],
                'sizes' => CarSize::options(),
                'fuels' => FuelType::options(),
                'colors' => ['Black', 'White'],
                'countries' => ['Germany', 'Ukraine'],
                'cities' => ['Berlin', 'Kyiv'],
            ],
        ]);
    }

    public function test_filters_meta_returns_empty_lists_and_enum_options_when_database_is_empty(): void
    {
        $this->getJson('/api/v1/filters/meta')
            ->assertOk()
            ->assertExactJson([
                'data' => [
                    'manufacturers' => [],
                    'dealers' => [],
                    'sizes' => CarSize::options(),
                    'fuels' => FuelType::options(),
                    'colors' => [],
                    'countries' => [],
                    'cities' => [],
                ],
            ]);
    }
}
