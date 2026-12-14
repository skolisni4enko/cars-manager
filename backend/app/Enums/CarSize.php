<?php

namespace App\Enums;

enum CarSize: string
{
    case Compact = 'compact';
    case Sedan = 'sedan';
    case Suv = 'suv';
    case Truck = 'truck';
    case Van = 'van';

    public function label(): string
    {
        return match ($this) {
            self::Compact => 'Compact',
            self::Sedan => 'Sedan',
            self::Suv => 'SUV',
            self::Truck => 'Truck',
            self::Van => 'Van',
        };
    }

    /**
     * @return list<array{value: string, label: string}>
     */
    public static function options(): array
    {
        return array_map(
            fn (self $case): array => [
                'value' => $case->value,
                'label' => $case->label(),
            ],
            self::cases(),
        );
    }
}
