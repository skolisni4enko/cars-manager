<?php

declare(strict_types=1);

namespace App\Models;

use Database\Factories\DealerFactory;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $name
 * @property string $city
 * @property string $country
 * @property int $employees_count
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read int|null $cars_count
 * @property-read Collection<int, Manufacturer> $manufacturers
 * @property-read Collection<int, Car> $cars
 */
class Dealer extends Model
{
    /** @use HasFactory<DealerFactory> */
    use HasFactory;

    /** @var list<string> */
    protected $fillable = [
        'name',
        'city',
        'country',
        'employees_count',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'employees_count' => 'integer',
        ];
    }

    /** @return BelongsToMany<Manufacturer, $this> */
    public function manufacturers(): BelongsToMany
    {
        return $this->belongsToMany(Manufacturer::class, 'dealer_manufacturer');
    }

    /** @return HasMany<Car, $this> */
    public function cars(): HasMany
    {
        return $this->hasMany(Car::class);
    }
}
