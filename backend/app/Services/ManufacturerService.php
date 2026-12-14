<?php

namespace App\Services;

use App\Models\Dealer;
use App\Models\Manufacturer;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ManufacturerService
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): Manufacturer
    {
        return DB::transaction(function () use ($data): Manufacturer {
            $manufacturer = Manufacturer::query()->create(Arr::only($data, [
                'name',
                'country',
            ]));

            if (is_array($data['dealer_ids'] ?? null)) {
                $manufacturer->dealers()->sync($data['dealer_ids']);
            }

            return $manufacturer->load('dealers')->loadCount(['dealers', 'cars']);
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(Manufacturer $manufacturer, array $data): Manufacturer
    {
        return DB::transaction(function () use ($manufacturer, $data): Manufacturer {
            if (is_array($data['dealer_ids'] ?? null)) {
                $incomingIds = array_map('intval', $data['dealer_ids']);
                $this->ensureNoCarsForRemovedDealers($manufacturer, $incomingIds);
                $manufacturer->dealers()->sync($incomingIds);
            }

            $manufacturer->update(Arr::only($data, [
                'name',
                'country',
            ]));

            return $manufacturer->unsetRelations()->load('dealers')->loadCount(['dealers', 'cars']);
        });
    }

    /**
     * @param  list<int>  $incomingDealerIds
     */
    private function ensureNoCarsForRemovedDealers(Manufacturer $manufacturer, array $incomingDealerIds): void
    {
        $blockedNames = Dealer::query()
            ->whereIn('id', $manufacturer->cars()->select('dealer_id')->distinct())
            ->when($incomingDealerIds !== [], function ($query) use ($incomingDealerIds): void {
                $query->whereNotIn('id', $incomingDealerIds);
            })
            ->orderBy('name')
            ->pluck('name');

        if ($blockedNames->isNotEmpty()) {
            $verb = $blockedNames->count() === 1 ? 'still has' : 'still have';

            throw ValidationException::withMessages([
                'dealer_ids' => "Cannot unlink {$blockedNames->implode(', ')} because they {$verb} cars of this manufacturer.",
            ]);
        }
    }
}
