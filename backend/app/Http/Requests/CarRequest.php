<?php

namespace App\Http\Requests;

use App\Enums\CarSize;
use App\Enums\FuelType;
use App\Helpers\RequestNormalizationHelper;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CarRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $merge = [];

        if ($this->has('model')) {
            $merge['model'] = RequestNormalizationHelper::squish($this->input('model'));
        }

        if ($this->has('color')) {
            $merge['color'] = RequestNormalizationHelper::normalizeColor($this->input('color'));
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
            'manufacturer_id' => ['required', 'integer', 'min:1', 'exists:manufacturers,id'],
            'dealer_id' => ['required', 'integer', 'min:1', 'exists:dealers,id'],
            'model' => ['required', 'string', 'max:255'],
            'size' => ['required', Rule::enum(CarSize::class)],
            'color' => ['required', 'string', 'max:50'],
            'fuel' => ['required', Rule::enum(FuelType::class)],
        ];
    }
}
