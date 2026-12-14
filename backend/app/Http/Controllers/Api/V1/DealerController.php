<?php

namespace App\Http\Controllers\Api\V1;

use App\Filters\DealerFilter;
use App\Http\Controllers\Controller;
use App\Http\Requests\DealerRequest;
use App\Http\Requests\IndexDealerRequest;
use App\Http\Resources\DealerResource;
use App\Models\Dealer;
use App\Services\DealerService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

class DealerController extends Controller
{
    public function __construct(
        private readonly DealerFilter $filter,
        private readonly DealerService $dealerService,
    ) {}

    public function index(IndexDealerRequest $request): AnonymousResourceCollection
    {
        $filters = $request->toDto();

        $query = Dealer::query()
            ->with('manufacturers')
            ->withCount('cars');

        $dealers = $this->filter
            ->apply($query, $filters)
            ->paginate($filters->perPage)
            ->withQueryString();

        return DealerResource::collection($dealers);
    }

    public function store(DealerRequest $request): JsonResponse
    {
        $dealer = $this->dealerService->create($request->validated());

        return DealerResource::make($dealer)
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }

    public function show(Dealer $dealer): DealerResource
    {
        return DealerResource::make(
            $dealer->load('manufacturers')->loadCount('cars'),
        );
    }

    public function update(DealerRequest $request, Dealer $dealer): DealerResource
    {
        $updated = $this->dealerService->update($dealer, $request->validated());

        return DealerResource::make($updated);
    }

    public function destroy(Dealer $dealer): Response
    {
        $dealer->delete();

        return response()->noContent();
    }
}
