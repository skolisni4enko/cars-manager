<?php

namespace App\Filters;

use App\DTO\DealerFilterDataDTO;
use App\Models\Dealer;
use Illuminate\Database\Eloquent\Builder;

class DealerFilter
{
    public const SORTABLE_COLUMNS = [
        'id',
        'name',
        'city',
        'country',
        'employees_count',
        'cars_count',
        'created_at',
    ];

    /**
     * @param  Builder<Dealer>  $query
     * @return Builder<Dealer>
     */
    public function apply(Builder $query, DealerFilterDataDTO $filters): Builder
    {
        if ($filters->search !== null) {
            $pattern = QueryFilterHelper::likePattern($filters->search);

            $query->where(function (Builder $subQuery) use ($pattern): void {
                QueryFilterHelper::whereLike($subQuery, 'name', $pattern);
                QueryFilterHelper::whereLike($subQuery, 'city', $pattern, 'or');
                QueryFilterHelper::whereLike($subQuery, 'country', $pattern, 'or');
            });
        }

        if ($filters->countries !== []) {
            $query->whereIn('country', $filters->countries);
        }

        if ($filters->cities !== []) {
            $query->whereIn('city', $filters->cities);
        }

        if ($filters->manufacturerIds !== []) {
            $query->whereHas('manufacturers', function (Builder $mq) use ($filters): void {
                $mq->whereIn('manufacturers.id', $filters->manufacturerIds);
            });
        }

        if ($filters->minEmployees !== null) {
            $query->where('employees_count', '>=', $filters->minEmployees);
        }

        if ($filters->maxEmployees !== null) {
            $query->where('employees_count', '<=', $filters->maxEmployees);
        }

        // Use has() instead of HAVING on cars_count: Laravel's paginate() strips select aliases during COUNT(*).
        if ($filters->minCars !== null) {
            $query->has('cars', '>=', $filters->minCars);
        }

        if ($filters->maxCars !== null) {
            $query->has('cars', '<=', $filters->maxCars);
        }

        QueryFilterHelper::applySorting($query, $filters->sortBy, $filters->sortDir, self::SORTABLE_COLUMNS, 'name');

        return $query;
    }
}
