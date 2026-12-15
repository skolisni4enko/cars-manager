<?php

namespace Tests\Feature\Api\V1;

use App\Models\Car;
use App\Models\Dealer;
use App\Models\Manufacturer;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class DealerApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_index_returns_paginated_dealers_and_preserves_query_string_in_links(): void
    {
        $alpha = Dealer::factory()->create(['name' => 'Alpha Motors', 'country' => 'Germany']);
        Dealer::factory()->create(['name' => 'Beta Motors', 'country' => 'Germany']);

        $response = $this->getJson('/api/v1/dealers?country[]=Germany&per_page=1&page=1');

        $response
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('data.0.id', $alpha->id);

        $nextLink = (string) $response->json('links.next');
        $this->assertStringContainsString('per_page=1', $nextLink);
        $this->assertStringContainsString('Germany', $nextLink);
    }

    public function test_index_filters_by_country_city_and_manufacturer(): void
    {
        $toyota = Manufacturer::factory()->create(['name' => 'Toyota']);
        $bmw = Manufacturer::factory()->create(['name' => 'BMW']);

        $kyivDealer = Dealer::factory()->create(['country' => 'Ukraine', 'city' => 'Kyiv']);
        $berlinDealer = Dealer::factory()->create(['country' => 'Germany', 'city' => 'Berlin']);

        $kyivDealer->manufacturers()->attach($toyota->id);
        $berlinDealer->manufacturers()->attach($bmw->id);

        $this->getJson('/api/v1/dealers?country[]=Ukraine')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $kyivDealer->id);

        $this->getJson('/api/v1/dealers?city[]=Kyiv')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $kyivDealer->id);

        $this->getJson('/api/v1/dealers?manufacturer_id[]='.$toyota->id)
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $kyivDealer->id);
    }

    public function test_index_filters_by_employee_and_car_count_ranges_including_zero(): void
    {
        $manufacturer = Manufacturer::factory()->create();

        $emptyDealer = Dealer::factory()->create(['employees_count' => 15]);
        $midDealer = Dealer::factory()->create(['employees_count' => 60]);
        $largeDealer = Dealer::factory()->create(['employees_count' => 180]);

        Car::factory()->count(2)->create(['manufacturer_id' => $manufacturer->id, 'dealer_id' => $midDealer->id]);
        Car::factory()->count(5)->create(['manufacturer_id' => $manufacturer->id, 'dealer_id' => $largeDealer->id]);

        $this->getJson('/api/v1/dealers?min_employees=50&max_employees=100')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $midDealer->id);

        $this->getJson('/api/v1/dealers?min_cars=0&max_cars=0')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $emptyDealer->id)
            ->assertJsonPath('data.0.cars_count', 0);

        $this->getJson('/api/v1/dealers?min_cars=2&max_cars=5&sort_by=cars_count&sort_dir=desc')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.id', $largeDealer->id)
            ->assertJsonPath('data.1.id', $midDealer->id);
    }

    public function test_index_searches_escaping_like_wildcards(): void
    {
        $withUnderscore = Dealer::factory()->create(['name' => 'Auto_Hub Kyiv']);
        Dealer::factory()->create(['name' => 'AutoXHub Kyiv']);

        $this->getJson('/api/v1/dealers?search='.urlencode('Auto_Hub'))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $withUnderscore->id);
    }

    public function test_store_creates_dealer_squishes_whitespace_and_syncs_manufacturers(): void
    {
        $manufacturers = Manufacturer::factory()->count(2)->create();

        $response = $this->postJson('/api/v1/dealers', [
            'name' => '  AutoHub   Kyiv  ',
            'city' => '  New   York  ',
            'country' => '  USA  ',
            'employees_count' => 45,
            'manufacturer_ids' => [$manufacturers[0]->id, $manufacturers[1]->id],
        ]);

        $response
            ->assertCreated()
            ->assertJsonPath('data.name', 'AutoHub Kyiv')
            ->assertJsonPath('data.city', 'New York')
            ->assertJsonPath('data.country', 'USA')
            ->assertJsonPath('data.employees_count', 45)
            ->assertJsonPath('data.cars_count', 0)
            ->assertJsonCount(2, 'data.manufacturers');
    }

    public function test_show_computes_dynamic_cars_count(): void
    {
        $manufacturer = Manufacturer::factory()->create();
        $dealer = Dealer::factory()->create();

        $this->getJson("/api/v1/dealers/{$dealer->id}")
            ->assertOk()
            ->assertJsonPath('data.cars_count', 0);

        $car = Car::factory()->create([
            'manufacturer_id' => $manufacturer->id,
            'dealer_id' => $dealer->id,
        ]);

        $this->getJson("/api/v1/dealers/{$dealer->id}")
            ->assertOk()
            ->assertJsonPath('data.cars_count', 1);

        $this->deleteJson("/api/v1/cars/{$car->id}")->assertNoContent();

        $this->getJson("/api/v1/dealers/{$dealer->id}")
            ->assertOk()
            ->assertJsonPath('data.cars_count', 0);
    }

    public function test_update_preserves_manufacturers_when_omitted_and_syncs_when_provided(): void
    {
        $manufacturers = Manufacturer::factory()->count(2)->create();
        $dealer = Dealer::factory()->create();
        $dealer->manufacturers()->sync([$manufacturers[0]->id]);

        $this->putJson("/api/v1/dealers/{$dealer->id}", [
            'name' => $dealer->name,
            'city' => $dealer->city,
            'country' => $dealer->country,
            'employees_count' => $dealer->employees_count + 5,
        ])
            ->assertOk()
            ->assertJsonCount(1, 'data.manufacturers');

        $this->putJson("/api/v1/dealers/{$dealer->id}", [
            'name' => $dealer->name,
            'city' => $dealer->city,
            'country' => $dealer->country,
            'employees_count' => $dealer->employees_count + 5,
            'manufacturer_ids' => [$manufacturers[1]->id],
        ])
            ->assertOk()
            ->assertJsonCount(1, 'data.manufacturers')
            ->assertJsonPath('data.manufacturers.0.id', $manufacturers[1]->id);
    }

    public function test_update_rejects_unlinking_manufacturer_that_still_has_cars(): void
    {
        $toyota = Manufacturer::factory()->create(['name' => 'Toyota']);
        $bmw = Manufacturer::factory()->create(['name' => 'BMW']);
        $dealer = Dealer::factory()->create();
        $dealer->manufacturers()->sync([$toyota->id, $bmw->id]);

        Car::factory()->create([
            'manufacturer_id' => $toyota->id,
            'dealer_id' => $dealer->id,
        ]);

        $response = $this->putJson("/api/v1/dealers/{$dealer->id}", [
            'name' => $dealer->name,
            'city' => $dealer->city,
            'country' => $dealer->country,
            'employees_count' => $dealer->employees_count,
            'manufacturer_ids' => [$bmw->id],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['manufacturer_ids']);

        $this->assertStringContainsString('Toyota', (string) $response->json('errors.manufacturer_ids.0'));
        $this->assertDatabaseHas('dealer_manufacturer', [
            'dealer_id' => $dealer->id,
            'manufacturer_id' => $toyota->id,
        ]);
    }

    public function test_destroy_cascades_to_cars_and_pivot_without_touching_unrelated_records(): void
    {
        $manufacturer = Manufacturer::factory()->create();
        $dealer = Dealer::factory()->create();
        $unrelatedDealer = Dealer::factory()->create();

        $dealer->manufacturers()->attach($manufacturer->id);
        $car = Car::factory()->create(['manufacturer_id' => $manufacturer->id, 'dealer_id' => $dealer->id]);
        $unrelatedCar = Car::factory()->create(['manufacturer_id' => $manufacturer->id, 'dealer_id' => $unrelatedDealer->id]);

        $this->deleteJson("/api/v1/dealers/{$dealer->id}")
            ->assertNoContent();

        $this->assertDatabaseMissing('dealers', ['id' => $dealer->id]);
        $this->assertDatabaseMissing('cars', ['id' => $car->id]);
        $this->assertDatabaseMissing('dealer_manufacturer', ['dealer_id' => $dealer->id]);
        $this->assertDatabaseHas('cars', ['id' => $unrelatedCar->id]);
        $this->assertDatabaseHas('manufacturers', ['id' => $manufacturer->id]);
    }

    /**
     * @param  array<string, mixed>  $payload
     * @param  list<string>  $expectedErrors
     */
    #[DataProvider('invalidPayloadProvider')]
    public function test_store_validates_payload(array $payload, array $expectedErrors): void
    {
        $this->postJson('/api/v1/dealers', $payload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors($expectedErrors);
    }

    /**
     * @return array<string, array{payload: array<string, mixed>, expectedErrors: list<string>}>
     */
    public static function invalidPayloadProvider(): array
    {
        return [
            'missing required fields' => [
                'payload' => [],
                'expectedErrors' => ['name', 'city', 'country', 'employees_count'],
            ],
            'negative employees and unknown manufacturer' => [
                'payload' => [
                    'name' => 'Test Dealer',
                    'city' => 'Kyiv',
                    'country' => 'Ukraine',
                    'employees_count' => -1,
                    'manufacturer_ids' => [999999],
                ],
                'expectedErrors' => ['employees_count', 'manufacturer_ids.0'],
            ],
            'oversized fields' => [
                'payload' => [
                    'name' => str_repeat('a', 256),
                    'city' => str_repeat('b', 101),
                    'country' => str_repeat('c', 101),
                    'employees_count' => 1000001,
                ],
                'expectedErrors' => ['name', 'city', 'country', 'employees_count'],
            ],
        ];
    }

    public function test_store_rejects_duplicate_manufacturer_ids(): void
    {
        $manufacturer = Manufacturer::factory()->create();

        $this->postJson('/api/v1/dealers', [
            'name' => 'AutoHub Kyiv',
            'city' => 'Kyiv',
            'country' => 'Ukraine',
            'employees_count' => 10,
            'manufacturer_ids' => [$manufacturer->id, $manufacturer->id],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['manufacturer_ids.0', 'manufacturer_ids.1']);
    }

    /**
     * @param  list<string>  $expectedErrors
     */
    #[DataProvider('invalidQueryProvider')]
    public function test_index_validates_query_params(string $queryString, array $expectedErrors): void
    {
        $this->getJson('/api/v1/dealers?'.$queryString)
            ->assertUnprocessable()
            ->assertJsonValidationErrors($expectedErrors);
    }

    /**
     * @return array<string, array{queryString: string, expectedErrors: list<string>}>
     */
    public static function invalidQueryProvider(): array
    {
        return [
            'inverted ranges' => [
                'queryString' => 'min_employees=50&max_employees=10&min_cars=10&max_cars=2',
                'expectedErrors' => ['max_employees', 'max_cars'],
            ],
            'invalid sort and pagination' => [
                'queryString' => 'sort_by=invalid&sort_dir=sideways&per_page=101&manufacturer_id[]=abc',
                'expectedErrors' => ['sort_by', 'sort_dir', 'per_page', 'manufacturer_id.0'],
            ],
        ];
    }
}
