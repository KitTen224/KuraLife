<?php

namespace App\Http\Middleware;

use App\Support\ApiResponse;
use Closure;
use Illuminate\Cache\RateLimiter;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class LoginRateLimit
{
    public function __construct(private readonly RateLimiter $limiter) {}

    public function handle(Request $request, Closure $next): Response
    {
        $email = mb_strtolower(trim((string) $request->input('email')));
        $key = 'auth-login:'.hash('sha256', $request->ip().'|'.$email);
        $maxAttempts = (int) config('kuralife.auth.login_rate_limit_attempts', 5);
        $decaySeconds = (int) config('kuralife.auth.login_rate_limit_decay_seconds', 900);

        if ($this->limiter->tooManyAttempts($key, $maxAttempts)) {
            $retryAfter = $this->limiter->availableIn($key);

            return ApiResponse::error(
                $request,
                'AUTH_RATE_LIMITED',
                'Too many failed login attempts. Try again later.',
                429,
                ['retry_after_seconds' => $retryAfter],
                ['Retry-After' => (string) $retryAfter],
            );
        }

        $response = $next($request);

        if ($response->getStatusCode() === 401) {
            $this->limiter->hit($key, $decaySeconds);
        } elseif ($response->getStatusCode() === 200) {
            $this->limiter->clear($key);
        }

        return $response;
    }
}
