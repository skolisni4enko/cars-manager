<?php

namespace App\Http\Controllers\Api\V1;

use App\Filters\QueryFilterHelper;
use App\Http\Controllers\Controller;
use App\Http\Requests\ManufacturerRequest;
use App\Http\Resources\ManufacturerResource;
use App\Models\Manufacturer;
use App\Services\ManufacturerService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

class ManufacturerController extends Controller
{
    public function __construct(
        private readonly ManufacturerService $manufacturerService,
    ) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:255'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = Manufacturer::query()
            ->withCount(['dealers', 'cars'])
            ->orderBy('name')
            ->orderBy('id');

        $search = $validated['search'] ?? null;
        if ($search !== null && $search !== '') {
            $pattern = QueryFilterHelper::likePattern($search);

            $query->where(function (Builder $subQuery) use ($pattern): void {
                QueryFilterHelper::whereLike($subQuery, 'name', $pattern);
                QueryFilterHelper::whereLike($subQuery, 'country', $pattern, 'or');
            });
        }

        $manufacturers = $query
            ->paginate((int) ($validated['per_page'] ?? 15))
            ->withQueryString();

        return ManufacturerResource::collection($manufacturers);
    }

    public function store(ManufacturerRequest $request): JsonResponse
    {
        $manufacturer = $this->manufacturerService->create($request->validated());

        return ManufacturerResource::make($manufacturer)
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }

    public function show(Manufacturer $manufacturer): ManufacturerResource
    {
        return ManufacturerResource::make(
            $manufacturer->load('dealers')->loadCount(['dealers', 'cars']),
        );
    }

    public function update(ManufacturerRequest $request, Manufacturer $manufacturer): ManufacturerResource
    {
        $updated = $this->manufacturerService->update($manufacturer, $request->validated());

        return ManufacturerResource::make($updated);
    }

    public function destroy(Manufacturer $manufacturer): Response
    {
        $manufacturer->delete();

        return response()->noContent();
    }
}
