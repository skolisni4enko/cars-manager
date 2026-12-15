.PHONY: setup reset up down test lint

setup:
	@[ -f .env ] || cp .env.example .env
	@[ -f backend/.env ] || cp backend/.env.example backend/.env
	docker compose up -d --build
	docker compose exec -T backend sh -c "mkdir -p storage/logs storage/framework/cache storage/framework/sessions storage/framework/views bootstrap/cache && chgrp -R www-data storage bootstrap/cache && chmod -R ug+rwX storage bootstrap/cache"
	docker compose exec -T backend composer install
	docker compose exec -T backend sh -c "grep -q '^APP_KEY=base64:' .env || php artisan key:generate"
	docker compose exec -T backend php artisan migrate --seed
	@echo ""
	@echo "Cars Manager is ready:"
	@echo "  SPA: http://localhost:5173"
	@echo "  API: http://localhost:8080/api/v1 (health: http://localhost:8080/up)"

reset:
	docker compose exec -T backend php artisan migrate:fresh --seed

up:
	docker compose up -d

down:
	docker compose down

test:
	docker compose exec -T backend php artisan test
	docker compose exec -T backend ./vendor/bin/phpstan analyse --memory-limit=512M
	docker compose exec -T backend ./vendor/bin/pint --test
	docker compose exec -T frontend npm run typecheck
	docker compose exec -T frontend npm run lint
	docker compose exec -T frontend npm run build

lint:
	docker compose exec -T backend ./vendor/bin/pint --test
	docker compose exec -T backend ./vendor/bin/phpstan analyse --memory-limit=512M
	docker compose exec -T frontend npm run typecheck
	docker compose exec -T frontend npm run lint
