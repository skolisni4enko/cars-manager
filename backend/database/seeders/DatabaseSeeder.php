<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\CarSize;
use App\Enums\FuelType;
use App\Models\Car;
use App\Models\Dealer;
use App\Models\Manufacturer;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        if (Manufacturer::query()->exists()) {
            return;
        }

        $manufacturersData = [
            ['name' => 'Toyota', 'country' => 'Japan'],
            ['name' => 'BMW', 'country' => 'Germany'],
            ['name' => 'Ford', 'country' => 'USA'],
            ['name' => 'Volkswagen', 'country' => 'Germany'],
            ['name' => 'Hyundai', 'country' => 'South Korea'],
            ['name' => 'Volvo', 'country' => 'Sweden'],
        ];

        /** @var array<string, Manufacturer> $manufacturers */
        $manufacturers = [];
        foreach ($manufacturersData as $item) {
            $manufacturers[$item['name']] = Manufacturer::query()->create($item);
        }

        /** @var list<array{name: string, city: string, country: string, employees_count: int, brands: list<string>}> $dealersData */
        $dealersData = [
            [
                'name' => 'AutoHub Kyiv',
                'city' => 'Kyiv',
                'country' => 'Ukraine',
                'employees_count' => 85,
                'brands' => ['Toyota', 'BMW', 'Volkswagen', 'Hyundai'],
            ],
            [
                'name' => 'Galicia Motors',
                'city' => 'Lviv',
                'country' => 'Ukraine',
                'employees_count' => 42,
                'brands' => ['Toyota', 'Ford', 'Hyundai'],
            ],
            [
                'name' => 'Dnipro Drive',
                'city' => 'Dnipro',
                'country' => 'Ukraine',
                'employees_count' => 64,
                'brands' => ['Volkswagen', 'Volvo'],
            ],
            [
                'name' => 'Brandenburg Auto',
                'city' => 'Berlin',
                'country' => 'Germany',
                'employees_count' => 140,
                'brands' => ['BMW', 'Volkswagen', 'Volvo', 'Ford'],
            ],
            [
                'name' => 'Bavaria Premium Cars',
                'city' => 'Munich',
                'country' => 'Germany',
                'employees_count' => 210,
                'brands' => ['BMW', 'Volkswagen', 'Toyota'],
            ],
            [
                'name' => 'Elbe Mobility',
                'city' => 'Hamburg',
                'country' => 'Germany',
                'employees_count' => 115,
                'brands' => ['Volkswagen', 'Volvo', 'Hyundai'],
            ],
            [
                'name' => 'Vistula Fleet Center',
                'city' => 'Warsaw',
                'country' => 'Poland',
                'employees_count' => 95,
                'brands' => ['Toyota', 'Ford', 'Hyundai', 'Volkswagen'],
            ],
            [
                'name' => 'Krakow Car Gallery',
                'city' => 'Krakow',
                'country' => 'Poland',
                'employees_count' => 53,
                'brands' => ['Toyota', 'Volvo'],
            ],
            [
                'name' => 'Thames Valley Motors',
                'city' => 'London',
                'country' => 'United Kingdom',
                'employees_count' => 245,
                'brands' => ['BMW', 'Ford', 'Volvo', 'Toyota'],
            ],
            [
                'name' => 'Northern Crown Auto',
                'city' => 'Manchester',
                'country' => 'United Kingdom',
                'employees_count' => 76,
                'brands' => ['Ford', 'Hyundai', 'Volkswagen'],
            ],
            [
                'name' => 'Seine Prestige Auto',
                'city' => 'Paris',
                'country' => 'France',
                'employees_count' => 168,
                'brands' => ['BMW', 'Toyota', 'Volvo'],
            ],
            [
                'name' => 'Rhone Valley Cars',
                'city' => 'Lyon',
                'country' => 'France',
                'employees_count' => 18,
                'brands' => ['Hyundai', 'Ford'],
            ],
        ];

        /** @var array<string, list<array{model: string, size: CarSize, fuels: list<FuelType>}>> $catalog */
        $catalog = [
            'Toyota' => [
                ['model' => 'Corolla', 'size' => CarSize::Sedan, 'fuels' => [FuelType::Petrol, FuelType::Hybrid]],
                ['model' => 'Yaris', 'size' => CarSize::Compact, 'fuels' => [FuelType::Petrol, FuelType::Hybrid]],
                ['model' => 'RAV4', 'size' => CarSize::Suv, 'fuels' => [FuelType::Hybrid, FuelType::Petrol]],
                ['model' => 'Hilux', 'size' => CarSize::Truck, 'fuels' => [FuelType::Diesel]],
                ['model' => 'Proace', 'size' => CarSize::Van, 'fuels' => [FuelType::Diesel, FuelType::Electric]],
            ],
            'BMW' => [
                ['model' => '1 Series', 'size' => CarSize::Compact, 'fuels' => [FuelType::Petrol, FuelType::Diesel]],
                ['model' => '3 Series', 'size' => CarSize::Sedan, 'fuels' => [FuelType::Petrol, FuelType::Diesel, FuelType::Hybrid]],
                ['model' => 'X5', 'size' => CarSize::Suv, 'fuels' => [FuelType::Diesel, FuelType::Hybrid, FuelType::Petrol]],
                ['model' => 'i4', 'size' => CarSize::Sedan, 'fuels' => [FuelType::Electric]],
                ['model' => 'iX', 'size' => CarSize::Suv, 'fuels' => [FuelType::Electric]],
            ],
            'Ford' => [
                ['model' => 'Fiesta', 'size' => CarSize::Compact, 'fuels' => [FuelType::Petrol, FuelType::Lpg]],
                ['model' => 'Mondeo', 'size' => CarSize::Sedan, 'fuels' => [FuelType::Diesel, FuelType::Hybrid]],
                ['model' => 'Explorer', 'size' => CarSize::Suv, 'fuels' => [FuelType::Hybrid, FuelType::Electric]],
                ['model' => 'Ranger', 'size' => CarSize::Truck, 'fuels' => [FuelType::Diesel, FuelType::Petrol]],
                ['model' => 'Transit Custom', 'size' => CarSize::Van, 'fuels' => [FuelType::Diesel, FuelType::Electric]],
            ],
            'Volkswagen' => [
                ['model' => 'Golf', 'size' => CarSize::Compact, 'fuels' => [FuelType::Petrol, FuelType::Diesel, FuelType::Lpg]],
                ['model' => 'Passat', 'size' => CarSize::Sedan, 'fuels' => [FuelType::Diesel, FuelType::Hybrid]],
                ['model' => 'Tiguan', 'size' => CarSize::Suv, 'fuels' => [FuelType::Petrol, FuelType::Diesel, FuelType::Hybrid]],
                ['model' => 'Amarok', 'size' => CarSize::Truck, 'fuels' => [FuelType::Diesel]],
                ['model' => 'Transporter', 'size' => CarSize::Van, 'fuels' => [FuelType::Diesel, FuelType::Electric]],
            ],
            'Hyundai' => [
                ['model' => 'i20', 'size' => CarSize::Compact, 'fuels' => [FuelType::Petrol, FuelType::Lpg]],
                ['model' => 'Elantra', 'size' => CarSize::Sedan, 'fuels' => [FuelType::Petrol, FuelType::Hybrid]],
                ['model' => 'Tucson', 'size' => CarSize::Suv, 'fuels' => [FuelType::Hybrid, FuelType::Diesel]],
                ['model' => 'Santa Cruz', 'size' => CarSize::Truck, 'fuels' => [FuelType::Petrol]],
                ['model' => 'Staria', 'size' => CarSize::Van, 'fuels' => [FuelType::Diesel, FuelType::Lpg]],
            ],
            'Volvo' => [
                ['model' => 'EX30', 'size' => CarSize::Compact, 'fuels' => [FuelType::Electric]],
                ['model' => 'S60', 'size' => CarSize::Sedan, 'fuels' => [FuelType::Petrol, FuelType::Hybrid]],
                ['model' => 'XC60', 'size' => CarSize::Suv, 'fuels' => [FuelType::Hybrid, FuelType::Diesel]],
                ['model' => 'XC90', 'size' => CarSize::Suv, 'fuels' => [FuelType::Hybrid, FuelType::Petrol]],
                ['model' => 'V90 Cross', 'size' => CarSize::Van, 'fuels' => [FuelType::Diesel, FuelType::Hybrid]],
            ],
        ];

        $colors = ['Black', 'White', 'Silver', 'Blue', 'Red', 'Gray', 'Green'];

        /** @var list<array{dealer: Dealer, brands: list<string>}> $seededDealers */
        $seededDealers = [];
        foreach ($dealersData as $dealerItem) {
            $dealer = Dealer::query()->create([
                'name' => $dealerItem['name'],
                'city' => $dealerItem['city'],
                'country' => $dealerItem['country'],
                'employees_count' => $dealerItem['employees_count'],
            ]);

            $manufacturerIds = array_map(
                static fn (string $brand): int => $manufacturers[$brand]->id,
                $dealerItem['brands'],
            );
            $dealer->manufacturers()->sync($manufacturerIds);

            $seededDealers[] = [
                'dealer' => $dealer,
                'brands' => $dealerItem['brands'],
            ];
        }

        // Seed 58 cars distributed across all 12 dealers and their attached manufacturers.
        $totalCars = 58;
        for ($i = 0; $i < $totalCars; $i++) {
            $dealerEntry = $seededDealers[$i % count($seededDealers)];
            $dealer = $dealerEntry['dealer'];
            $brands = $dealerEntry['brands'];
            $brand = $brands[intdiv($i, count($seededDealers)) % count($brands)];
            $brandCatalog = $catalog[$brand];
            $spec = $brandCatalog[$i % count($brandCatalog)];
            $fuel = $spec['fuels'][$i % count($spec['fuels'])];
            $color = $colors[$i % count($colors)];

            Car::query()->create([
                'manufacturer_id' => $manufacturers[$brand]->id,
                'dealer_id' => $dealer->id,
                'model' => $spec['model'],
                'size' => $spec['size'],
                'color' => $color,
                'fuel' => $fuel,
            ]);
        }
    }
}
