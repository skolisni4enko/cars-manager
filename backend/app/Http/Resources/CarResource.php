<?php

namespace App\Http\Resources;

use App\Models\Car;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Car
 */
class CarResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'model' => $this->model,
            'size' => $this->size->value,
            'size_label' => $this->size->label(),
            'color' => $this->color,
            'fuel' => $this->fuel->value,
            'fuel_label' => $this->fuel->label(),
            'manufacturer_id' => $this->manufacturer_id,
            'dealer_id' => $this->dealer_id,
            'manufacturer' => $this->whenLoaded(
                'manufacturer',
                fn (): ?array => $this->manufacturer !== null
                    ? ManufacturerResource::summary($this->manufacturer)
                    : null,
            ),
            'dealer' => $this->whenLoaded(
                'dealer',
                fn (): ?array => $this->dealer !== null
                    ? DealerResource::summary($this->dealer)
                    : null,
            ),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
