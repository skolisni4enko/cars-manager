<?php

namespace Tests\Feature;

use App\Enums\CarSize;
use App\Enums\FuelType;
use App\Models\Car;
use App\Models\Dealer;
use App\Models\Manufacturer;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class ModelsAndSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_models_cast_attributes_and_resolve_relationships(): void
    {
        $manufacturer = Manufacturer::factory()->create([
            'name' => 'Toyota',
            'country' => 'Japan',
        ]);

        $dealer = Dealer::factory()->create([
            'name' => 'AutoHub Kyiv',
            'city' => 'Kyiv',
            'country' => 'Ukraine',
            'employees_count' => 45,
        ]);

        $dealer->manufacturers()->attach($manufacturer->id);

        $car = Car::factory()->create([
            'manufacturer_id' => $manufacturer->id,
            'dealer_id' => $dealer->id,
            'model' => 'RAV4',
            'size' => CarSize::Suv,
            'color' => 'White',
            'fuel' => FuelType::Hybrid,
        ]);

        $freshCar = Car::query()->with(['manufacturer', 'dealer'])->findOrFail($car->id);

        $this->assertSame(CarSize::Suv, $freshCar->size);
        $this->assertSame(FuelType::Hybrid, $freshCar->fuel);
        $this->assertSame($manufacturer->id, $freshCar->manufacturer?->id);
        $this->assertSame($dealer->id, $freshCar->dealer?->id);

        $freshDealer = Dealer::query()->with('manufacturers')->withCount('cars')->findOrFail($dealer->id);
        $this->assertSame(45, $freshDealer->employees_count);
        $this->assertSame(1, $freshDealer->cars_count);
        $this->assertCount(1, $freshDealer->manufacturers);

        $freshManufacturer = Manufacturer::query()->withCount(['dealers', 'cars'])->findOrFail($manufacturer->id);
        $this->assertSame(1, $freshManufacturer->dealers_count);
        $this->assertSame(1, $freshManufacturer->cars_count);
    }

    public function test_deleting_manufacturer_or_dealer_cascades_to_cars_and_pivot(): void
    {
        $manufacturer = Manufacturer::factory()->create();
        $dealerA = Dealer::factory()->create();
        $dealerB = Dealer::factory()->create();

        $dealerA->manufacturers()->attach($manufacturer->id);
        $dealerB->manufacturers()->attach($manufacturer->id);

        $carA = Car::factory()->create([
            'manufacturer_id' => $manufacturer->id,
            'dealer_id' => $dealerA->id,
        ]);
        $carB = Car::factory()->create([
            'manufacturer_id' => $manufacturer->id,
            'dealer_id' => $dealerB->id,
        ]);

        $dealerA->delete();

        $this->assertDatabaseMissing('cars', ['id' => $carA->id]);
        $this->assertDatabaseMissing('dealer_manufacturer', [
            'dealer_id' => $dealerA->id,
            'manufacturer_id' => $manufacturer->id,
        ]);
        $this->assertDatabaseHas('cars', ['id' => $carB->id]);

        $manufacturer->delete();

        $this->assertDatabaseMissing('cars', ['id' => $carB->id]);
        $this->assertDatabaseMissing('dealer_manufacturer', [
            'dealer_id' => $dealerB->id,
            'manufacturer_id' => $manufacturer->id,
        ]);
    }

    public function test_database_seeder_populates_expected_counts_and_invariants(): void
    {
        $this->seed(DatabaseSeeder::class);

        $this->assertSame(6, Manufacturer::query()->count());
        $this->assertSame(12, Dealer::query()->count());
        $this->assertSame(58, Car::query()->count());

        $dealers = Dealer::query()->with('manufacturers')->get();
        foreach ($dealers as $dealer) {
            $this->assertGreaterThanOrEqual(10, $dealer->employees_count);
            $this->assertLessThanOrEqual(250, $dealer->employees_count);
            $this->assertGreaterThanOrEqual(2, $dealer->manufacturers->count());
        }

        foreach (Car::query()->get() as $car) {
            $this->assertTrue(
                DB::table('dealer_manufacturer')
                    ->where('dealer_id', $car->dealer_id)
                    ->where('manufacturer_id', $car->manufacturer_id)
                    ->exists(),
            );
        }

        $this->assertCount(count(CarSize::cases()), Car::query()->distinct()->pluck('size'));
        $this->assertCount(count(FuelType::cases()), Car::query()->distinct()->pluck('fuel'));

        // Re-running the seeder is idempotent
        $this->seed(DatabaseSeeder::class);
        $this->assertSame(6, Manufacturer::query()->count());
        $this->assertSame(58, Car::query()->count());
    }
}
