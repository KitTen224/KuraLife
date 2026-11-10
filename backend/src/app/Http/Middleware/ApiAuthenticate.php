<?php

namespace App\Http\Middleware;

use App\Support\ApiResponse;
use Closure;
use Illuminate\Auth\AuthManager;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;
use Symfony\Component\HttpFoundation\Response;

final class ApiAuthenticate
{
    public function __construct(private readonly AuthManager $auth) {}

    public function handle(Request $request, Closure $next): Response
    {
        $plainToken = $request->bearerToken();

        if (! is_string($plainToken) || trim($plainToken) === '') {
            return ApiResponse::error($request, 'UNAUTHENTICATED', 'Authentication is required.', 401);
        }

        $accessToken = PersonalAccessToken::findToken($plainToken);

        if ($accessToken?->expires_at?->isPast()) {
            return ApiResponse::error($request, 'SESSION_EXPIRED', 'The authentication session has expired.', 401);
        }

        $guard = $this->auth->guard('sanctum');
        $guard->forgetUser();
        $user = $guard->user();

        if ($user === null || $user->account_status !== 'active') {
            return ApiResponse::error($request, 'UNAUTHENTICATED', 'Authentication is required.', 401);
        }

        $request->attributes->set('access_token', $accessToken);
        $request->setUserResolver(static fn () => $user);

        return $next($request);
    }
}
