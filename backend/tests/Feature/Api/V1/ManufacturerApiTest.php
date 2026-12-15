<?php

namespace Tests\Feature\Api\V1;

use App\Models\Car;
use App\Models\Dealer;
use App\Models\Manufacturer;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class ManufacturerApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_index_returns_paginated_manufacturers_with_counts_and_query_string_links(): void
    {
        $audi = Manufacturer::factory()->create(['name' => 'Audi']);
        $bmw = Manufacturer::factory()->create(['name' => 'BMW']);
        Manufacturer::factory()->create(['name' => 'Volvo']);

        $dealers = Dealer::factory()->count(2)->create();
        $audi->dealers()->attach([$dealers[0]->id, $dealers[1]->id]);
        Car::factory()->count(3)->create([
            'manufacturer_id' => $audi->id,
            'dealer_id' => $dealers[0]->id,
        ]);

        $response = $this->getJson('/api/v1/manufacturers?per_page=2&page=1');

        $response
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonPath('data.0.id', $audi->id)
            ->assertJsonPath('data.0.dealers_count', 2)
            ->assertJsonPath('data.0.cars_count', 3)
            ->assertJsonPath('data.1.id', $bmw->id);

        $this->assertStringContainsString('per_page=2', (string) $response->json('links.next'));
    }

    public function test_index_searches_by_name_and_country_escaping_like_wildcards(): void
    {
        $literalPercent = Manufacturer::factory()->create([
            'name' => '100% Electric Motors',
            'country' => 'Norway',
        ]);
        $volvo = Manufacturer::factory()->create([
            'name' => '1000 Motors',
            'country' => 'Sweden',
        ]);

        $this->getJson('/api/v1/manufacturers?search='.urlencode('100%'))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $literalPercent->id);

        $this->getJson('/api/v1/manufacturers?search=Sweden')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $volvo->id);
    }

    public function test_store_creates_manufacturer_and_syncs_dealers(): void
    {
        $dealers = Dealer::factory()->count(2)->create();

        $response = $this->postJson('/api/v1/manufacturers', [
            'name' => '  Toyota  ',
            'country' => '  Japan  ',
            'dealer_ids' => [$dealers[0]->id, $dealers[1]->id],
        ]);

        $response
            ->assertCreated()
            ->assertJsonPath('data.name', 'Toyota')
            ->assertJsonPath('data.country', 'Japan')
            ->assertJsonPath('data.dealers_count', 2)
            ->assertJsonPath('data.cars_count', 0)
            ->assertJsonCount(2, 'data.dealers');

        $manufacturerId = (int) $response->json('data.id');
        $this->assertDatabaseHas('dealer_manufacturer', [
            'manufacturer_id' => $manufacturerId,
            'dealer_id' => $dealers[0]->id,
        ]);
    }

    public function test_show_returns_manufacturer_with_relations_and_counts(): void
    {
        $manufacturer = Manufacturer::factory()->create();
        $dealer = Dealer::factory()->create();
        $manufacturer->dealers()->attach($dealer->id);
        Car::factory()->create([
            'manufacturer_id' => $manufacturer->id,
            'dealer_id' => $dealer->id,
        ]);

        $this->getJson("/api/v1/manufacturers/{$manufacturer->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $manufacturer->id)
            ->assertJsonPath('data.dealers_count', 1)
            ->assertJsonPath('data.cars_count', 1)
            ->assertJsonPath('data.dealers.0.id', $dealer->id);
    }

    public function test_update_allows_keeping_own_name_and_unlinking_dealers_without_cars(): void
    {
        $manufacturer = Manufacturer::factory()->create(['name' => 'Toyota', 'country' => 'Japan']);
        $dealers = Dealer::factory()->count(2)->create();
        $manufacturer->dealers()->sync([$dealers[0]->id, $dealers[1]->id]);
        Car::factory()->create([
            'manufacturer_id' => $manufacturer->id,
            'dealer_id' => $dealers[0]->id,
        ]);

        $this->putJson("/api/v1/manufacturers/{$manufacturer->id}", [
            'name' => 'Toyota',
            'country' => 'Germany',
            'dealer_ids' => [$dealers[0]->id],
        ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Toyota')
            ->assertJsonPath('data.country', 'Germany')
            ->assertJsonCount(1, 'data.dealers');

        $this->assertDatabaseMissing('dealer_manufacturer', [
            'manufacturer_id' => $manufacturer->id,
            'dealer_id' => $dealers[1]->id,
        ]);
    }

    public function test_update_rejects_unlinking_dealer_that_still_has_cars(): void
    {
        $manufacturer = Manufacturer::factory()->create(['name' => 'Toyota']);
        $kyivDealer = Dealer::factory()->create(['name' => 'AutoHub Kyiv']);
        $lvivDealer = Dealer::factory()->create(['name' => 'Galicia Motors']);

        $manufacturer->dealers()->sync([$kyivDealer->id, $lvivDealer->id]);
        Car::factory()->create([
            'manufacturer_id' => $manufacturer->id,
            'dealer_id' => $kyivDealer->id,
        ]);

        $response = $this->putJson("/api/v1/manufacturers/{$manufacturer->id}", [
            'name' => $manufacturer->name,
            'country' => $manufacturer->country,
            'dealer_ids' => [$lvivDealer->id],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['dealer_ids']);

        $this->assertStringContainsString('AutoHub Kyiv', (string) $response->json('errors.dealer_ids.0'));
        $this->assertDatabaseHas('dealer_manufacturer', [
            'manufacturer_id' => $manufacturer->id,
            'dealer_id' => $kyivDealer->id,
        ]);
    }

    public function test_destroy_cascades_to_cars_and_pivot_without_touching_unrelated_records(): void
    {
        $manufacturer = Manufacturer::factory()->create();
        $unrelatedManufacturer = Manufacturer::factory()->create();
        $dealer = Dealer::factory()->create();

        $manufacturer->dealers()->attach($dealer->id);
        $car = Car::factory()->create([
            'manufacturer_id' => $manufacturer->id,
            'dealer_id' => $dealer->id,
        ]);
        $unrelatedCar = Car::factory()->create([
            'manufacturer_id' => $unrelatedManufacturer->id,
            'dealer_id' => $dealer->id,
        ]);

        $this->deleteJson("/api/v1/manufacturers/{$manufacturer->id}")
            ->assertNoContent();

        $this->assertDatabaseMissing('manufacturers', ['id' => $manufacturer->id]);
        $this->assertDatabaseMissing('cars', ['id' => $car->id]);
        $this->assertDatabaseMissing('dealer_manufacturer', ['manufacturer_id' => $manufacturer->id]);
        $this->assertDatabaseHas('cars', ['id' => $unrelatedCar->id]);
        $this->assertDatabaseHas('dealers', ['id' => $dealer->id]);
    }

    /**
     * @param  array<string, mixed>  $payload
     * @param  list<string>  $expectedErrors
     */
    #[DataProvider('invalidPayloadProvider')]
    public function test_store_validates_payload(array $payload, array $expectedErrors): void
    {
        $this->postJson('/api/v1/manufacturers', $payload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors($expectedErrors);
    }

    /**
     * @return array<string, array{payload: array<string, mixed>, expectedErrors: list<string>}>
     */
    public static function invalidPayloadProvider(): array
    {
        return [
            'empty name and unknown dealer' => [
                'payload' => ['name' => '', 'dealer_ids' => [999999]],
                'expectedErrors' => ['name', 'dealer_ids.0'],
            ],
            'oversized name and country' => [
                'payload' => ['name' => str_repeat('a', 256), 'country' => str_repeat('b', 101)],
                'expectedErrors' => ['name', 'country'],
            ],
        ];
    }

    public function test_store_rejects_duplicate_name_and_duplicate_dealer_ids(): void
    {
        $existing = Manufacturer::factory()->create(['name' => 'Toyota']);
        $dealer = Dealer::factory()->create();

        $this->postJson('/api/v1/manufacturers', [
            'name' => $existing->name,
            'dealer_ids' => [$dealer->id, $dealer->id],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name', 'dealer_ids.0', 'dealer_ids.1']);
    }

    public function test_update_rejects_duplicate_name_of_another_manufacturer(): void
    {
        $toyota = Manufacturer::factory()->create(['name' => 'Toyota']);
        $bmw = Manufacturer::factory()->create(['name' => 'BMW']);

        $this->putJson("/api/v1/manufacturers/{$toyota->id}", [
            'name' => $bmw->name,
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name']);
    }

    public function test_index_validates_per_page_bounds(): void
    {
        $this->getJson('/api/v1/manufacturers?per_page=0')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['per_page']);

        $this->getJson('/api/v1/manufacturers?per_page=101')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['per_page']);
    }
}
