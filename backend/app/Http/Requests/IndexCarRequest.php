<?php

namespace App\Http\Requests;

use App\DTO\CarFilterDataDTO;
use App\Enums\CarSize;
use App\Enums\FuelType;
use App\Filters\CarFilter;
use App\Helpers\RequestNormalizationHelper;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class IndexCarRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $normalized = RequestNormalizationHelper::normalizeArrayFields(
            $this->all(),
            ['manufacturer_id', 'dealer_id', 'size', 'color', 'fuel', 'country', 'city'],
        );

        if (isset($normalized['color']) && is_array($normalized['color'])) {
            $normalized['color'] = array_values(array_unique(array_filter(
                array_map(
                    fn (mixed $item): mixed => RequestNormalizationHelper::normalizeColor($item),
                    $normalized['color'],
                ),
                fn (mixed $item): bool => $item !== '' && $item !== null,
            ), SORT_REGULAR));
        }

        if ($normalized !== []) {
            $this->merge($normalized);
        }
    }

    /**
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        return [
            'search' => ['nullable', 'string', 'max:255'],
            'manufacturer_id' => ['nullable', 'array', 'max:100'],
            'manufacturer_id.*' => ['integer', 'min:1'],
            'dealer_id' => ['nullable', 'array', 'max:100'],
            'dealer_id.*' => ['integer', 'min:1'],
            'size' => ['nullable', 'array', 'max:100'],
            'size.*' => [Rule::enum(CarSize::class)],
            'color' => ['nullable', 'array', 'max:100'],
            'color.*' => ['string', 'max:50'],
            'fuel' => ['nullable', 'array', 'max:100'],
            'fuel.*' => [Rule::enum(FuelType::class)],
            'country' => ['nullable', 'array', 'max:100'],
            'country.*' => ['string', 'max:100'],
            'city' => ['nullable', 'array', 'max:100'],
            'city.*' => ['string', 'max:100'],
            'sort_by' => ['nullable', 'string', Rule::in(CarFilter::SORTABLE_COLUMNS)],
            'sort_dir' => ['nullable', 'string', Rule::in(['asc', 'desc'])],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }

    public function toDto(): CarFilterDataDTO
    {
        return CarFilterDataDTO::fromValidated($this->validated());
    }
}
