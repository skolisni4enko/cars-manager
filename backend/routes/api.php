<?php

use App\Http\Controllers\Api\V1\CarController;
use App\Http\Controllers\Api\V1\DealerController;
use App\Http\Controllers\Api\V1\FilterMetadataController;
use App\Http\Controllers\Api\V1\ManufacturerController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')
    ->middleware('throttle:api')
    ->group(function (): void {
        Route::get('/filters/meta', FilterMetadataController::class);

        Route::apiResource('manufacturers', ManufacturerController::class)->whereNumber('manufacturer');
        Route::apiResource('dealers', DealerController::class)->whereNumber('dealer');
        Route::apiResource('cars', CarController::class)->whereNumber('car');
    });
