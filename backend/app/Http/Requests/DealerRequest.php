<?php

namespace App\Http\Requests;

use App\Helpers\RequestNormalizationHelper;
use Illuminate\Foundation\Http\FormRequest;

class DealerRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $merge = [];

        foreach (['name', 'city', 'country'] as $field) {
            if ($this->has($field)) {
                $merge[$field] = RequestNormalizationHelper::squish($this->input($field));
            }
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
            'name' => ['required', 'string', 'max:255'],
            'city' => ['required', 'string', 'max:100'],
            'country' => ['required', 'string', 'max:100'],
            'employees_count' => ['required', 'integer', 'min:0', 'max:1000000'],
            'manufacturer_ids' => ['nullable', 'array', 'max:100'],
            'manufacturer_ids.*' => ['integer', 'min:1', 'distinct', 'exists:manufacturers,id'],
        ];
    }
}
