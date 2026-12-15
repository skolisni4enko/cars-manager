<?php

namespace Tests\Feature\Api\V1;

use App\Enums\CarSize;
use App\Enums\FuelType;
use App\Models\Car;
use App\Models\Dealer;
use App\Models\Manufacturer;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Route;
use PHPUnit\Framework\Attributes\DataProvider;
use RuntimeException;
use Tests\TestCase;

class CarApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_index_returns_paginated_cars_and_preserves_filters_in_links(): void
    {
        $manufacturer = Manufacturer::factory()->create();
        $dealer = Dealer::factory()->create();

        Car::factory()->count(3)->create([
            'manufacturer_id' => $manufacturer->id,
            'dealer_id' => $dealer->id,
            'size' => CarSize::Suv,
        ]);

        $response = $this->getJson('/api/v1/cars?size[]=suv&per_page=2&page=1');

        $response
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('meta.last_page', 2);

        $nextLink = (string) $response->json('links.next');
        $this->assertStringContainsString('per_page=2', $nextLink);
        $this->assertStringContainsString('suv', $nextLink);
    }

    public function test_index_filters_by_individual_and_combined_criteria(): void
    {
        $toyota = Manufacturer::factory()->create(['name' => 'Toyota']);
        $bmw = Manufacturer::factory()->create(['name' => 'BMW']);

        $kyivDealer = Dealer::factory()->create(['country' => 'Ukraine', 'city' => 'Kyiv']);
        $berlinDealer = Dealer::factory()->create(['country' => 'Germany', 'city' => 'Berlin']);

        $rav4 = Car::factory()->create([
            'manufacturer_id' => $toyota->id,
            'dealer_id' => $kyivDealer->id,
            'model' => 'RAV4',
            'size' => CarSize::Suv,
            'color' => 'White',
            'fuel' => FuelType::Hybrid,
        ]);
        $series3 = Car::factory()->create([
            'manufacturer_id' => $bmw->id,
            'dealer_id' => $berlinDealer->id,
            'model' => '3 Series',
            'size' => CarSize::Sedan,
            'color' => 'Black',
            'fuel' => FuelType::Diesel,
        ]);

        // Multi-select OR via CSV syntax
        $this->getJson('/api/v1/cars?size=suv,sedan')
            ->assertOk()
            ->assertJsonCount(2, 'data');

        // Combined AND across all filters (including lowercase color normalization)
        $query = http_build_query([
            'manufacturer_id' => [$toyota->id],
            'dealer_id' => [$kyivDealer->id],
            'size' => ['suv'],
            'color' => ['white'],
            'fuel' => ['hybrid'],
            'country' => ['Ukraine'],
            'city' => ['Kyiv'],
            'search' => 'RAV4',
        ]);

        $this->getJson('/api/v1/cars?'.$query)
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $rav4->id);

        // Sorting ascending by model ("3 Series" before "RAV4")
        $this->getJson('/api/v1/cars?sort_by=model&sort_dir=asc')
            ->assertOk()
            ->assertJsonPath('data.0.id', $series3->id);
    }

    public function test_index_search_escapes_like_wildcards(): void
    {
        $withPercent = Car::factory()->create(['model' => 'EV 100% Edition']);
        Car::factory()->create(['model' => 'EV 1000 Edition']);

        $this->getJson('/api/v1/cars?search='.urlencode('100%'))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $withPercent->id);
    }

    public function test_store_creates_car_normalizes_color_and_auto_links_dealer_manufacturer(): void
    {
        $existingBrand = Manufacturer::factory()->create();
        $newBrand = Manufacturer::factory()->create();
        $dealer = Dealer::factory()->create();
        $dealer->manufacturers()->attach($existingBrand->id);

        $response = $this->postJson('/api/v1/cars', [
            'manufacturer_id' => $newBrand->id,
            'dealer_id' => $dealer->id,
            'model' => '  Corolla   Cross  ',
            'size' => 'sedan',
            'color' => '  dark   blue  ',
            'fuel' => 'hybrid',
        ]);

        $response
            ->assertCreated()
            ->assertJsonPath('data.model', 'Corolla Cross')
            ->assertJsonPath('data.color', 'Dark Blue')
            ->assertJsonPath('data.size_label', 'Sedan')
            ->assertJsonPath('data.fuel_label', 'Hybrid')
            ->assertJsonPath('data.manufacturer.id', $newBrand->id)
            ->assertJsonPath('data.dealer.id', $dealer->id);

        $this->assertDatabaseHas('dealer_manufacturer', [
            'dealer_id' => $dealer->id,
            'manufacturer_id' => $existingBrand->id,
        ]);
        $this->assertDatabaseHas('dealer_manufacturer', [
            'dealer_id' => $dealer->id,
            'manufacturer_id' => $newBrand->id,
        ]);
    }

    public function test_show_returns_snake_case_car_contract(): void
    {
        $car = Car::factory()->create();

        $response = $this->getJson("/api/v1/cars/{$car->id}")->assertOk();

        $this->assertSame(
            [
                'id',
                'model',
                'size',
                'size_label',
                'color',
                'fuel',
                'fuel_label',
                'manufacturer_id',
                'dealer_id',
                'manufacturer',
                'dealer',
                'created_at',
                'updated_at',
            ],
            array_keys($response->json('data')),
        );
    }

    public function test_update_modifies_car_and_preserves_previous_partnerships(): void
    {
        $toyota = Manufacturer::factory()->create(['name' => 'Toyota']);
        $ford = Manufacturer::factory()->create(['name' => 'Ford']);
        $kyivDealer = Dealer::factory()->create();
        $lvivDealer = Dealer::factory()->create();

        $kyivDealer->manufacturers()->attach($toyota->id);
        $car = Car::factory()->create([
            'manufacturer_id' => $toyota->id,
            'dealer_id' => $kyivDealer->id,
        ]);

        $this->putJson("/api/v1/cars/{$car->id}", [
            'manufacturer_id' => $ford->id,
            'dealer_id' => $lvivDealer->id,
            'model' => 'Ranger',
            'size' => 'truck',
            'color' => 'rEd',
            'fuel' => 'diesel',
        ])
            ->assertOk()
            ->assertJsonPath('data.model', 'Ranger')
            ->assertJsonPath('data.color', 'Red')
            ->assertJsonPath('data.manufacturer.id', $ford->id)
            ->assertJsonPath('data.dealer.id', $lvivDealer->id);

        $this->assertDatabaseHas('dealer_manufacturer', [
            'dealer_id' => $lvivDealer->id,
            'manufacturer_id' => $ford->id,
        ]);
        $this->assertDatabaseHas('dealer_manufacturer', [
            'dealer_id' => $kyivDealer->id,
            'manufacturer_id' => $toyota->id,
        ]);
    }

    public function test_destroy_deletes_car_without_removing_manufacturer_or_dealer(): void
    {
        $car = Car::factory()->create();

        $this->deleteJson("/api/v1/cars/{$car->id}")->assertNoContent();

        $this->assertDatabaseMissing('cars', ['id' => $car->id]);
        $this->assertDatabaseHas('manufacturers', ['id' => $car->manufacturer_id]);
        $this->assertDatabaseHas('dealers', ['id' => $car->dealer_id]);
    }

    /**
     * @param  array<string, mixed>  $payload
     * @param  list<string>  $expectedErrors
     */
    #[DataProvider('invalidPayloadProvider')]
    public function test_store_validates_payload(array $payload, array $expectedErrors): void
    {
        $this->postJson('/api/v1/cars', $payload)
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
                'expectedErrors' => ['manufacturer_id', 'dealer_id', 'model', 'size', 'color', 'fuel'],
            ],
            'invalid enums, unknown relations, and oversized strings' => [
                'payload' => [
                    'manufacturer_id' => 999999,
                    'dealer_id' => 999999,
                    'model' => str_repeat('m', 256),
                    'size' => 'invalid_size',
                    'color' => str_repeat('c', 51),
                    'fuel' => 'invalid_fuel',
                ],
                'expectedErrors' => ['manufacturer_id', 'dealer_id', 'model', 'size', 'color', 'fuel'],
            ],
            'whitespace-only color' => [
                'payload' => [
                    'manufacturer_id' => 999999,
                    'dealer_id' => 999999,
                    'model' => 'Corolla',
                    'size' => 'sedan',
                    'color' => '   ',
                    'fuel' => 'petrol',
                ],
                'expectedErrors' => ['color'],
            ],
        ];
    }

    /**
     * @param  list<string>  $expectedErrors
     */
    #[DataProvider('invalidQueryProvider')]
    public function test_index_validates_query_params(string $queryString, array $expectedErrors): void
    {
        $this->getJson('/api/v1/cars?'.$queryString)
            ->assertUnprocessable()
            ->assertJsonValidationErrors($expectedErrors);
    }

    /**
     * @return array<string, array{queryString: string, expectedErrors: list<string>}>
     */
    public static function invalidQueryProvider(): array
    {
        return [
            'invalid enum and sorting values' => [
                'queryString' => 'size[]=invalid&fuel[]=invalid&sort_dir=wrong&sort_by=invalid&per_page=101',
                'expectedErrors' => ['size.0', 'fuel.0', 'sort_dir', 'sort_by', 'per_page'],
            ],
            'non-integer ids and nested color array' => [
                'queryString' => 'manufacturer_id[]=abc&dealer_id[]=xyz&color[0][nested]=bad',
                'expectedErrors' => ['manufacturer_id.0', 'dealer_id.0', 'color.0'],
            ],
        ];
    }

    public function test_api_returns_safe_json_for_404_500_and_rate_limiting(): void
    {
        config(['app.debug' => false]);

        $this->get('/api/v1/cars/999999')
            ->assertNotFound()
            ->assertExactJson(['message' => 'Resource not found.']);

        $this->get('/api/v1/cars/not-a-number')
            ->assertNotFound()
            ->assertExactJson(['message' => 'Resource not found.']);

        Route::prefix('api/v1')
            ->middleware('throttle:api')
            ->get('/_test-error', function (): void {
                throw new RuntimeException('Internal detail');
            });

        $this->get('/api/v1/_test-error')
            ->assertStatus(500)
            ->assertExactJson(['message' => 'Internal server error.']);

        // In local debug mode, Laravel's detailed JSON error stays available
        config(['app.debug' => true]);
        $this->get('/api/v1/_test-error')
            ->assertStatus(500)
            ->assertJsonPath('message', 'Internal detail');

        RateLimiter::for('api', fn (): Limit => Limit::perMinute(2)->by('test-client'));

        $this->getJson('/api/v1/filters/meta')->assertOk();
        $this->getJson('/api/v1/filters/meta')->assertOk();

        $this->getJson('/api/v1/filters/meta')
            ->assertStatus(429)
            ->assertJsonStructure(['message'])
            ->assertJsonMissingPath('trace');
    }
}
