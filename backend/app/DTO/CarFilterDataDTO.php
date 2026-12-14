<?php

namespace App\DTO;

readonly class CarFilterDataDTO
{
    /**
     * @param  list<int>  $manufacturerIds
     * @param  list<int>  $dealerIds
     * @param  list<string>  $sizes
     * @param  list<string>  $colors
     * @param  list<string>  $fuels
     * @param  list<string>  $countries
     * @param  list<string>  $cities
     */
    public function __construct(
        public ?string $search = null,
        public array $manufacturerIds = [],
        public array $dealerIds = [],
        public array $sizes = [],
        public array $colors = [],
        public array $fuels = [],
        public array $countries = [],
        public array $cities = [],
        public string $sortBy = 'id',
        public string $sortDir = 'asc',
        public int $perPage = 15,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public static function fromValidated(array $data): self
    {
        $search = isset($data['search']) && $data['search'] !== '' ? (string) $data['search'] : null;

        return new self(
            search: $search,
            manufacturerIds: array_values(array_map('intval', $data['manufacturer_id'] ?? [])),
            dealerIds: array_values(array_map('intval', $data['dealer_id'] ?? [])),
            sizes: array_values(array_map('strval', $data['size'] ?? [])),
            colors: array_values(array_map('strval', $data['color'] ?? [])),
            fuels: array_values(array_map('strval', $data['fuel'] ?? [])),
            countries: array_values(array_map('strval', $data['country'] ?? [])),
            cities: array_values(array_map('strval', $data['city'] ?? [])),
            sortBy: (string) ($data['sort_by'] ?? 'id'),
            sortDir: (string) ($data['sort_dir'] ?? 'asc'),
            perPage: (int) ($data['per_page'] ?? 15),
        );
    }
}
