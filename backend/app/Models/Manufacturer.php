<?php

declare(strict_types=1);

namespace App\Models;

use Database\Factories\ManufacturerFactory;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $name
 * @property string|null $country
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read int|null $dealers_count
 * @property-read int|null $cars_count
 * @property-read Collection<int, Dealer> $dealers
 * @property-read Collection<int, Car> $cars
 */
class Manufacturer extends Model
{
    /** @use HasFactory<ManufacturerFactory> */
    use HasFactory;

    /** @var list<string> */
    protected $fillable = [
        'name',
        'country',
    ];

    /** @return BelongsToMany<Dealer, $this> */
    public function dealers(): BelongsToMany
    {
        return $this->belongsToMany(Dealer::class, 'dealer_manufacturer');
    }

    /** @return HasMany<Car, $this> */
    public function cars(): HasMany
    {
        return $this->hasMany(Car::class);
    }
}
