<?php

namespace App\DTO;

readonly class DealerFilterDataDTO
{
    /**
     * @param  list<string>  $countries
     * @param  list<string>  $cities
     * @param  list<int>  $manufacturerIds
     */
    public function __construct(
        public ?string $search = null,
        public array $countries = [],
        public array $cities = [],
        public array $manufacturerIds = [],
        public ?int $minEmployees = null,
        public ?int $maxEmployees = null,
        public ?int $minCars = null,
        public ?int $maxCars = null,
        public string $sortBy = 'name',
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
            countries: array_values(array_map('strval', $data['country'] ?? [])),
            cities: array_values(array_map('strval', $data['city'] ?? [])),
            manufacturerIds: array_values(array_map('intval', $data['manufacturer_id'] ?? [])),
            minEmployees: isset($data['min_employees']) ? (int) $data['min_employees'] : null,
            maxEmployees: isset($data['max_employees']) ? (int) $data['max_employees'] : null,
            minCars: isset($data['min_cars']) ? (int) $data['min_cars'] : null,
            maxCars: isset($data['max_cars']) ? (int) $data['max_cars'] : null,
            sortBy: (string) ($data['sort_by'] ?? 'name'),
            sortDir: (string) ($data['sort_dir'] ?? 'asc'),
            perPage: (int) ($data['per_page'] ?? 15),
        );
    }
}
