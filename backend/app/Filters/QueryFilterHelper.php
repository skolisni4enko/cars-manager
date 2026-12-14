<?php

namespace App\Filters;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

final class QueryFilterHelper
{
    public static function likePattern(string $term): string
    {
        $escaped = str_replace(['!', '%', '_'], ['!!', '!%', '!_'], $term);

        return '%'.$escaped.'%';
    }

    /**
     * Explicit ESCAPE '!' keeps wildcard escaping consistent between MySQL (prod) and SQLite (tests).
     *
     * @template TModel of Model
     *
     * @param  Builder<TModel>  $query
     */
    public static function whereLike(Builder $query, string $column, string $pattern, string $boolean = 'and'): void
    {
        $wrapped = $query->getGrammar()->wrap($column);
        $query->whereRaw("{$wrapped} like ? escape '!'", [$pattern], $boolean);
    }

    /**
     * @template TModel of Model
     *
     * @param  Builder<TModel>  $query
     * @param  list<string>  $allowedColumns
     */
    public static function applySorting(
        Builder $query,
        string $sortBy,
        string $sortDir,
        array $allowedColumns,
        string $defaultColumn,
    ): void {
        $column = in_array($sortBy, $allowedColumns, true) ? $sortBy : $defaultColumn;
        $direction = strtolower($sortDir) === 'desc' ? 'desc' : 'asc';

        $query->orderBy($column, $direction);

        if ($column !== 'id') {
            $query->orderBy('id', $direction);
        }
    }
}
