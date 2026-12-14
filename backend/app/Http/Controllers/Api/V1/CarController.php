<?php

namespace App\Http\Controllers\Api\V1;

use App\Filters\CarFilter;
use App\Http\Controllers\Controller;
use App\Http\Requests\CarRequest;
use App\Http\Requests\IndexCarRequest;
use App\Http\Resources\CarResource;
use App\Models\Car;
use App\Services\CarService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

class CarController extends Controller
{
    public function __construct(
        private readonly CarFilter $filter,
        private readonly CarService $carService,
    ) {}

    public function index(IndexCarRequest $request): AnonymousResourceCollection
    {
        $filters = $request->toDto();

        $cars = $this->filter
            ->apply(Car::query()->with(['manufacturer', 'dealer']), $filters)
            ->paginate($filters->perPage)
            ->withQueryString();

        return CarResource::collection($cars);
    }

    public function store(CarRequest $request): JsonResponse
    {
        $car = $this->carService->create($request->validated());

        return CarResource::make($car)
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }

    public function show(Car $car): CarResource
    {
        return CarResource::make($car->load(['manufacturer', 'dealer']));
    }

    public function update(CarRequest $request, Car $car): CarResource
    {
        $updated = $this->carService->update($car, $request->validated());

        return CarResource::make($updated);
    }

    public function destroy(Car $car): Response
    {
        $car->delete();

        return response()->noContent();
    }
}
