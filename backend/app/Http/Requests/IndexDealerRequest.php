<?php

namespace App\Http\Requests;

use App\DTO\DealerFilterDataDTO;
use App\Filters\DealerFilter;
use App\Helpers\RequestNormalizationHelper;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class IndexDealerRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $normalized = RequestNormalizationHelper::normalizeArrayFields(
            $this->all(),
            ['country', 'city', 'manufacturer_id'],
        );

        if ($normalized !== []) {
            $this->merge($normalized);
        }
    }

    /**
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        $maxEmployeesRules = ['nullable', 'integer', 'min:0', 'max:1000000'];
        if (filter_var($this->input('min_employees'), FILTER_VALIDATE_INT) !== false) {
            $maxEmployeesRules[] = 'gte:min_employees';
        }

        $maxCarsRules = ['nullable', 'integer', 'min:0', 'max:1000000'];
        if (filter_var($this->input('min_cars'), FILTER_VALIDATE_INT) !== false) {
            $maxCarsRules[] = 'gte:min_cars';
        }

        return [
            'search' => ['nullable', 'string', 'max:255'],
            'country' => ['nullable', 'array', 'max:100'],
            'country.*' => ['string', 'max:100'],
            'city' => ['nullable', 'array', 'max:100'],
            'city.*' => ['string', 'max:100'],
            'manufacturer_id' => ['nullable', 'array', 'max:100'],
            'manufacturer_id.*' => ['integer', 'min:1'],
            'min_employees' => ['nullable', 'integer', 'min:0', 'max:1000000'],
            'max_employees' => $maxEmployeesRules,
            'min_cars' => ['nullable', 'integer', 'min:0', 'max:1000000'],
            'max_cars' => $maxCarsRules,
            'sort_by' => ['nullable', 'string', Rule::in(DealerFilter::SORTABLE_COLUMNS)],
            'sort_dir' => ['nullable', 'string', Rule::in(['asc', 'desc'])],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }

    public function toDto(): DealerFilterDataDTO
    {
        return DealerFilterDataDTO::fromValidated($this->validated());
    }
}
