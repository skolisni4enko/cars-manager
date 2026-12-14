<?php

namespace App\Http\Requests;

use App\Helpers\RequestNormalizationHelper;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ManufacturerRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $merge = [];

        if ($this->has('name')) {
            $merge['name'] = RequestNormalizationHelper::squish($this->input('name'));
        }

        if ($this->has('country')) {
            $country = RequestNormalizationHelper::squish($this->input('country'));
            $merge['country'] = $country === '' ? null : $country;
        }

        if ($merge !== []) {
            $this->merge($merge);
        }
    }

    /**
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        return [
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('manufacturers', 'name')->ignore($this->route('manufacturer')),
            ],
            'country' => ['nullable', 'string', 'max:100'],
            'dealer_ids' => ['nullable', 'array', 'max:100'],
            'dealer_ids.*' => ['integer', 'min:1', 'distinct', 'exists:dealers,id'],
        ];
    }
}
