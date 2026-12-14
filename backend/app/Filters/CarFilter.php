<?php

namespace App\Filters;

use App\DTO\CarFilterDataDTO;
use App\Models\Car;
use Illuminate\Database\Eloquent\Builder;

class CarFilter
{
    public const SORTABLE_COLUMNS = [
        'id',
        'model',
        'size',
        'color',
        'fuel',
        'created_at',
    ];

    /**
     * @param  Builder<Car>  $query
     * @return Builder<Car>
     */
    public function apply(Builder $query, CarFilterDataDTO $filters): Builder
    {
        if ($filters->search !== null) {
            $pattern = QueryFilterHelper::likePattern($filters->search);

            $query->where(function (Builder $subQuery) use ($pattern): void {
                QueryFilterHelper::whereLike($subQuery, 'model', $pattern);
                QueryFilterHelper::whereLike($subQuery, 'color', $pattern, 'or');

                $subQuery
                    ->orWhereHas('manufacturer', function (Builder $mq) use ($pattern): void {
                        QueryFilterHelper::whereLike($mq, 'name', $pattern);
                    })
                    ->orWhereHas('dealer', function (Builder $dq) use ($pattern): void {
                        QueryFilterHelper::whereLike($dq, 'name', $pattern);
                    });
            });
        }

        if ($filters->manufacturerIds !== []) {
            $query->whereIn('manufacturer_id', $filters->manufacturerIds);
        }

        if ($filters->dealerIds !== []) {
            $query->whereIn('dealer_id', $filters->dealerIds);
        }

        if ($filters->sizes !== []) {
            $query->whereIn('size', $filters->sizes);
        }

        if ($filters->colors !== []) {
            $query->whereIn('color', $filters->colors);
        }

        if ($filters->fuels !== []) {
            $query->whereIn('fuel', $filters->fuels);
        }

        if ($filters->countries !== [] || $filters->cities !== []) {
            $query->whereHas('dealer', function (Builder $dq) use ($filters): void {
                if ($filters->countries !== []) {
                    $dq->whereIn('country', $filters->countries);
                }

                if ($filters->cities !== []) {
                    $dq->whereIn('city', $filters->cities);
                }
            });
        }

        QueryFilterHelper::applySorting($query, $filters->sortBy, $filters->sortDir, self::SORTABLE_COLUMNS, 'id');

        return $query;
    }
}
