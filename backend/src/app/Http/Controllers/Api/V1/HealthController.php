<?php

namespace App\Http\Controllers\Api\V1;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

final class HealthController
{
    public function __invoke(Request $request): JsonResponse
    {
        $requestId = (string) $request->attributes->get('request_id');

        try {
            DB::connection()->getPdo();
            DB::select('select 1');
        } catch (Throwable) {
            Log::warning('Database health check failed.', ['request_id' => $requestId]);

            return response()->json([
                'data' => [
                    'status' => 'degraded',
                    'database' => 'down',
                ],
                'request_id' => $requestId,
            ], 503);
        }

        return response()->json([
            'data' => [
                'status' => 'ok',
                'database' => 'up',
            ],
            'request_id' => $requestId,
        ]);
    }
}
