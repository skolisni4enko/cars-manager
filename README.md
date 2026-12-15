# Cars Manager

[![CI](https://github.com/skolisni4enko/cars-manager/actions/workflows/ci.yml/badge.svg)](https://github.com/skolisni4enko/cars-manager/actions/workflows/ci.yml)

Full-stack Laravel + React app for managing **Manufacturers**, **Dealers**, and **Cars**, with CRUD for all entities and live server-side filtering on the **All Cars** and **All Dealers** pages.

## Stack

- **Backend:** Laravel 12 (PHP 8.3), MySQL 8.0, PHPUnit 11 (SQLite `:memory:`), Larastan (level 6), Pint
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router, TanStack Query, Axios, Oxlint
- **Environment:** Docker Compose (`mysql`, `backend`, `nginx`, `frontend`)

## Quick Start

```bash
make setup
```

This creates `.env` files from examples if missing, builds and starts the containers, ensures `storage/` permissions for PHP-FPM, installs Composer dependencies, generates `APP_KEY`, runs migrations, and seeds sample data (6 manufacturers, 12 dealers, 58 cars).

Re-running `make setup` keeps existing data. Use `make reset` to run a clean `migrate:fresh --seed`.

Services once up:
- **App (Vite dev server with `/api` proxy):** `http://localhost:5173`
- **API (Nginx):** `http://localhost:8080/api/v1` (health check: `http://localhost:8080/up`)

### Manual Setup

```bash
cp .env.example .env
cp backend/.env.example backend/.env
docker compose up -d --build
docker compose exec backend composer install
docker compose exec backend php artisan key:generate
docker compose exec backend php artisan migrate --seed
```

## API Overview

Base URL: `/api/v1`

| Endpoint | Methods | Notes |
| --- | --- | --- |
| `/cars`, `/cars/{car}` | `GET`, `POST`, `PUT`, `DELETE` | Multi-select filters (`manufacturer_id[]`, `dealer_id[]`, `size[]`, `color[]`, `fuel[]`, `country[]`, `city[]`), `search`, sorting, pagination |
| `/dealers`, `/dealers/{dealer}` | `GET`, `POST`, `PUT`, `DELETE` | Filters (`country[]`, `city[]`, `manufacturer_id[]`), ranges (`min/max_employees`, `min/max_cars`), `search`, sorting, pagination |
| `/manufacturers`, `/manufacturers/{manufacturer}` | `GET`, `POST`, `PUT`, `DELETE` | `search`, pagination, dealer partnership management |
| `/filters/meta` | `GET` | Distinct filter options, enum labels, manufacturers, and dealers for live UI filters |

## Architecture

Backend schema, indexes, domain invariants (`dealer_manufacturer` sync, `422` unlink guard, dynamic `cars_count`), and production trade-offs are documented in [docs/architecture.md](docs/architecture.md).

## Tests & Checks

Run the full check suite with `make test`, or individually:

```bash
# Backend tests (SQLite :memory:)
docker compose exec backend php artisan test

# Backend static analysis & formatting
docker compose exec backend ./vendor/bin/phpstan analyse --memory-limit=512M
docker compose exec backend ./vendor/bin/pint --test

# Frontend typecheck, lint & build
docker compose exec frontend npm run typecheck
docker compose exec frontend npm run lint
docker compose exec frontend npm run build
```
