<?php

use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Route;

Route::get('/', function (): JsonResponse {
    return response()->json([
        'service' => 'Cars Manager API',
        'version' => 'v1',
        'health' => '/up',
    ]);
})->withoutMiddleware('web');
