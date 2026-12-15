# Architecture Notes

## System Overview

The project runs as four Docker Compose services:
- `frontend` (React 19 + TypeScript + Vite on `:5173`) proxies `/api/*` requests to `nginx`.
- `nginx` (`:8080`) forwards PHP requests to `backend:9000` (PHP 8.3-FPM, Laravel 12).
- `mysql` (MySQL 8.0) stores application data (`cars_manager`).

## Database Schema & Indexes

```mermaid
erDiagram
    MANUFACTURERS ||--o{ DEALER_MANUFACTURER : "has"
    DEALERS ||--o{ DEALER_MANUFACTURER : "has"
    MANUFACTURERS ||--o{ CARS : "produces"
    DEALERS ||--o{ CARS : "sells"

    MANUFACTURERS {
        bigint id PK
        varchar name UK
        varchar country "nullable"
    }
    DEALERS {
        bigint id PK
        varchar name
        varchar city
        varchar country
        int employees_count "unsigned"
    }
    DEALER_MANUFACTURER {
        bigint dealer_id PK,FK
        bigint manufacturer_id PK,FK
    }
    CARS {
        bigint id PK
        bigint manufacturer_id FK
        bigint dealer_id FK
        varchar model
        varchar size "CarSize enum"
        varchar color
        varchar fuel "FuelType enum"
    }
```

- **Cascades:** all foreign keys (`dealer_manufacturer` and `cars`) use `ON DELETE CASCADE`, so removing a manufacturer or dealer cleans up dependent pivot rows and cars atomically.
- **Indexes:** besides primary/foreign keys and `manufacturers.name` (unique), migrations add indexes for the main filter paths: `dealers(country, city)`, `dealers(employees_count)`, `cars(size, fuel)`, and `cars(color)`.

## Backend Structure

Requests under `/api/v1` follow a slim Laravel flow without a redundant Repository layer:

`Controller` → `FormRequest` (validation & normalization) → `Filter` / `Service` → `API Resource` (`snake_case` JSON)

- **Reads & deletes:** controllers query Eloquent directly with explicit `with()` / `withCount()` and delegate multi-criteria filtering to `CarFilter` and `DealerFilter` (configured via typed filter DTOs). `Model::preventLazyLoading()` is enabled outside production to catch accidental N+1 queries.
- **Writes:** `CarService`, `DealerService`, and `ManufacturerService` wrap mutations and pivot synchronization in `DB::transaction()`.
- **Enums & formatting:** `CarSize` and `FuelType` are PHP backed string enums with human-readable labels; colors are normalized to Title Case, and string fields (`name`, `model`, `city`, `country`) are squished before validation.

## Key Domain Decisions

- **Pivot consistency (`dealer_manufacturer` ↔ `cars`):**
  - Creating or updating a car runs `DB::table('dealer_manufacturer')->insertOrIgnore(...)` in the same transaction so a dealer never ends up with cars from an unlinked manufacturer.
  - Updating a dealer's `manufacturer_ids` or a manufacturer's `dealer_ids` checks for existing cars inside the transaction and returns `422` listing the exact conflicting names if an active link would be removed.
- **Dynamic `cars_count`:** computed via `withCount('cars')` rather than a stored counter column to avoid counter drift on creates, reassignments, or cascading deletes. Filtering by `min_cars` / `max_cars` uses `has('cars', ...)` instead of `HAVING` because Laravel's `paginate()` drops select aliases when running its `COUNT(*)` query in MySQL.
- **Wildcard-safe search:** `LIKE` queries escape `%`, `_`, and `!` with an explicit `ESCAPE '!'` clause so search behaves identically on MySQL (runtime) and SQLite `:memory:` (PHPUnit).

## Production Considerations

Kept intentionally out of scope for this task, but straightforward to add on top of the current structure:
- **Auth & authorization:** Laravel Sanctum + model Policies (e.g., scoping managers to assigned dealers).
- **Soft deletes / audit trail:** replace hard `ON DELETE CASCADE` with archival workflows if historical records must be retained.
- **Scale & delivery:** cache `/api/v1/filters/meta` with write-time invalidation and serve the built React bundle directly from Nginx.
