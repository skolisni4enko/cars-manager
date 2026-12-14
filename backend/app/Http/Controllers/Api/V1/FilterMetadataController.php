<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\FilterMetadataService;
use Illuminate\Http\JsonResponse;

class FilterMetadataController extends Controller
{
    public function __construct(
        private readonly FilterMetadataService $filterMetadataService,
    ) {}

    public function __invoke(): JsonResponse
    {
        return response()->json([
            'data' => $this->filterMetadataService->getMetadata(),
        ]);
    }
}
