<?php

namespace App\Support;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class ApiResponse
{
    public static function success(Request $request, mixed $data, int $status = 200, array $meta = []): JsonResponse
    {
        $payload = [
            'data' => $data,
            'request_id' => self::requestId($request),
        ];

        if ($meta !== []) {
            $payload['meta'] = $meta;
        }

        return response()->json($payload, $status);
    }

    public static function noContent(Request $request): Response
    {
        return response()->noContent()->header('X-Request-Id', self::requestId($request));
    }

    public static function error(
        Request $request,
        string $code,
        string $message,
        int $status,
        array $details = [],
        array $headers = [],
    ): JsonResponse {
        return response()->json([
            'error' => [
                'code' => $code,
                'message' => $message,
                'details' => $details,
            ],
            'request_id' => self::requestId($request),
        ], $status, $headers);
    }

    private static function requestId(Request $request): string
    {
        return (string) ($request->attributes->get('request_id') ?: 'unknown');
    }
}
