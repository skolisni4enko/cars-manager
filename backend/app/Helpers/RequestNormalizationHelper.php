<?php

namespace App\Helpers;

use Illuminate\Support\Str;

final class RequestNormalizationHelper
{
    public static function squish(mixed $value): mixed
    {
        return is_string($value) ? Str::squish($value) : $value;
    }

    public static function normalizeColor(mixed $value): mixed
    {
        if (! is_string($value)) {
            return $value;
        }

        $squished = Str::squish($value);

        return $squished === '' ? '' : Str::title($squished);
    }

    /**
     * Normalize CSV strings or single scalars into trimmed non-empty arrays for array filter fields.
     *
     * @param  array<string, mixed>  $input
     * @param  list<string>  $fields
     * @return array<string, mixed>
     */
    public static function normalizeArrayFields(array $input, array $fields): array
    {
        $normalized = [];

        foreach ($fields as $field) {
            if (! array_key_exists($field, $input)) {
                continue;
            }

            $value = $input[$field];

            if (is_string($value)) {
                $items = array_map('trim', explode(',', $value));
                $normalized[$field] = array_values(array_filter(
                    $items,
                    fn (string $item): bool => $item !== '',
                ));
            } elseif (is_array($value)) {
                $items = array_map(
                    fn (mixed $item): mixed => is_string($item) ? trim($item) : $item,
                    $value,
                );
                $normalized[$field] = array_values(array_filter(
                    $items,
                    fn (mixed $item): bool => $item !== '' && $item !== null,
                ));
            }
        }

        if (isset($input['sort_dir']) && is_string($input['sort_dir'])) {
            $normalized['sort_dir'] = strtolower(trim($input['sort_dir']));
        }

        return $normalized;
    }
}
