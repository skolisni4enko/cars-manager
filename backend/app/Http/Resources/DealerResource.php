<?php

namespace App\Http\Resources;

use App\Models\Dealer;
use App\Models\Manufacturer;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Dealer
 */
class DealerResource extends JsonResource
{
    /**
     * @return array{id: int, name: string, city: string, country: string}
     */
    public static function summary(Dealer $dealer): array
    {
        return [
            'id' => $dealer->id,
            'name' => $dealer->name,
            'city' => $dealer->city,
            'country' => $dealer->country,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'city' => $this->city,
            'country' => $this->country,
            'employees_count' => $this->employees_count,
            'cars_count' => $this->whenCounted('cars'),
            'manufacturers' => $this->whenLoaded(
                'manufacturers',
                fn (): array => $this->manufacturers
                    ->map(fn (Manufacturer $manufacturer): array => ManufacturerResource::summary($manufacturer))
                    ->values()
                    ->all(),
            ),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
