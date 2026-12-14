<?php

namespace App\Http\Resources;

use App\Models\Dealer;
use App\Models\Manufacturer;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Manufacturer
 */
class ManufacturerResource extends JsonResource
{
    /**
     * @return array{id: int, name: string, country: ?string}
     */
    public static function summary(Manufacturer $manufacturer): array
    {
        return [
            'id' => $manufacturer->id,
            'name' => $manufacturer->name,
            'country' => $manufacturer->country,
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
            'country' => $this->country,
            'dealers_count' => $this->whenCounted('dealers'),
            'cars_count' => $this->whenCounted('cars'),
            'dealers' => $this->whenLoaded(
                'dealers',
                fn (): array => $this->dealers
                    ->map(fn (Dealer $dealer): array => DealerResource::summary($dealer))
                    ->values()
                    ->all(),
            ),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
