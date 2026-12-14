<?php

namespace App\Services;

use App\Models\Dealer;
use App\Models\Manufacturer;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class DealerService
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): Dealer
    {
        return DB::transaction(function () use ($data): Dealer {
            $dealer = Dealer::query()->create(Arr::only($data, [
                'name',
                'city',
                'country',
                'employees_count',
            ]));

            if (is_array($data['manufacturer_ids'] ?? null)) {
                $dealer->manufacturers()->sync($data['manufacturer_ids']);
            }

            return $dealer->load('manufacturers')->loadCount('cars');
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(Dealer $dealer, array $data): Dealer
    {
        return DB::transaction(function () use ($dealer, $data): Dealer {
            if (is_array($data['manufacturer_ids'] ?? null)) {
                $incomingIds = array_map('intval', $data['manufacturer_ids']);
                $this->ensureNoCarsForRemovedManufacturers($dealer, $incomingIds);
                $dealer->manufacturers()->sync($incomingIds);
            }

            $dealer->update(Arr::only($data, [
                'name',
                'city',
                'country',
                'employees_count',
            ]));

            return $dealer->unsetRelations()->load('manufacturers')->loadCount('cars');
        });
    }

    /**
     * @param  list<int>  $incomingManufacturerIds
     */
    private function ensureNoCarsForRemovedManufacturers(Dealer $dealer, array $incomingManufacturerIds): void
    {
        $blockedNames = Manufacturer::query()
            ->whereIn('id', $dealer->cars()->select('manufacturer_id')->distinct())
            ->when($incomingManufacturerIds !== [], function ($query) use ($incomingManufacturerIds): void {
                $query->whereNotIn('id', $incomingManufacturerIds);
            })
            ->orderBy('name')
            ->pluck('name');

        if ($blockedNames->isNotEmpty()) {
            $label = $blockedNames->count() === 1 ? 'this manufacturer' : 'these manufacturers';

            throw ValidationException::withMessages([
                'manufacturer_ids' => "Cannot unlink {$blockedNames->implode(', ')} because this dealer still has cars of {$label}.",
            ]);
        }
    }
}
