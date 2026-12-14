<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\CarSize;
use App\Enums\FuelType;
use Database\Factories\CarFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $manufacturer_id
 * @property int $dealer_id
 * @property string $model
 * @property CarSize $size
 * @property string $color
 * @property FuelType $fuel
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Manufacturer|null $manufacturer
 * @property-read Dealer|null $dealer
 */
class Car extends Model
{
    /** @use HasFactory<CarFactory> */
    use HasFactory;

    /** @var list<string> */
    protected $fillable = [
        'manufacturer_id',
        'dealer_id',
        'model',
        'size',
        'color',
        'fuel',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'manufacturer_id' => 'integer',
            'dealer_id' => 'integer',
            'size' => CarSize::class,
            'fuel' => FuelType::class,
        ];
    }

    /** @return BelongsTo<Manufacturer, $this> */
    public function manufacturer(): BelongsTo
    {
        return $this->belongsTo(Manufacturer::class);
    }

    /** @return BelongsTo<Dealer, $this> */
    public function dealer(): BelongsTo
    {
        return $this->belongsTo(Dealer::class);
    }
}
