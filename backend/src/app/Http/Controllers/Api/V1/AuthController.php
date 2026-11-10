<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\User;
use App\Support\ApiResponse;
use App\Support\UserPresenter;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Laravel\Sanctum\PersonalAccessToken;
use Throwable;

final class AuthController
{
    public function register(Request $request): JsonResponse
    {
        $email = self::normalizeEmail($request->input('email'));
        $displayName = self::normalizeDisplayName($request->input('display_name'));
        $validator = Validator::make([
            ...$request->all(),
            'email' => $email,
            'display_name' => $displayName,
        ], [
            'email' => ['required', 'string', 'email:rfc', 'max:254'],
            'password' => ['required', 'string', 'min:12', 'max:72'],
            'password_confirmation' => ['required', 'same:password'],
            'display_name' => ['nullable', 'string', 'max:80'],
        ]);

        if ($validator->fails()) {
            return ApiResponse::error($request, 'VALIDATION_ERROR', 'The request could not be validated.', 422, $validator->errors()->toArray());
        }

        if (User::where('email_normalized', $email)->exists()) {
            return ApiResponse::error($request, 'EMAIL_ALREADY_EXISTS', 'Unable to create an account with these credentials.', 409);
        }

        try {
            [$user, $token] = DB::transaction(function () use ($email, $displayName, $request): array {
                $user = User::create([
                    'name' => $displayName ?? '',
                    'email' => $email,
                    'email_normalized' => $email,
                    'password' => Hash::make((string) $request->input('password')),
                    'account_status' => 'active',
                ]);

                $user->profile()->create([
                    'display_name' => $displayName,
                ]);

                $expiresAt = now()->addDays((int) config('auth.api_token_lifetime_days', 30));

                return [$user->load('profile'), $user->createToken('mobile', ['*'], $expiresAt)];
            });
        } catch (QueryException $exception) {
            if (self::isUniqueViolation($exception)) {
                return ApiResponse::error($request, 'EMAIL_ALREADY_EXISTS', 'Unable to create an account with these credentials.', 409);
            }

            throw $exception;
        }

        return ApiResponse::success($request, self::authPayload($user, $token), 201);
    }

    public function login(Request $request): JsonResponse
    {
        $email = self::normalizeEmail($request->input('email'));
        $validator = Validator::make([
            ...$request->all(),
            'email' => $email,
        ], [
            'email' => ['required', 'string', 'email:rfc', 'max:254'],
            'password' => ['required', 'string'],
        ]);

        if ($validator->fails()) {
            return ApiResponse::error($request, 'VALIDATION_ERROR', 'The request could not be validated.', 422, $validator->errors()->toArray());
        }

        $user = User::where('email_normalized', $email)->first();
        $passwordHash = $user?->password ?: '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC35.2eJ5f6Gg0Qx20';

        if ($user === null || $user->account_status !== 'active' || ! Hash::check((string) $request->input('password'), $passwordHash)) {
            return ApiResponse::error($request, 'INVALID_CREDENTIALS', 'The email or password is incorrect.', 401);
        }

        $user->forceFill(['last_login_at' => now()])->save();
        $expiresAt = now()->addDays((int) config('auth.api_token_lifetime_days', 30));
        $token = $user->createToken('mobile', ['*'], $expiresAt);

        return ApiResponse::success($request, self::authPayload($user->load('profile'), $token));
    }

    public function session(Request $request): JsonResponse
    {
        return ApiResponse::success($request, ['user' => UserPresenter::summary($request->user())]);
    }

    public function logout(Request $request): JsonResponse
    {
        $accessToken = $request->attributes->get('access_token');

        if ($accessToken instanceof PersonalAccessToken) {
            $accessToken->delete();
        }

        return ApiResponse::success($request, null);
    }

    /** @return array<string, mixed> */
    private static function authPayload(User $user, object $token): array
    {
        return [
            'user' => UserPresenter::summary($user),
            'access_token' => $token->plainTextToken,
            'token_type' => 'Bearer',
            'expires_at' => $token->accessToken->expires_at?->toISOString(),
        ];
    }

    private static function normalizeEmail(mixed $email): mixed
    {
        return is_string($email) ? mb_strtolower(trim($email)) : $email;
    }

    private static function normalizeDisplayName(mixed $displayName): mixed
    {
        if ($displayName === null) {
            return null;
        }

        return is_string($displayName) && trim($displayName) !== '' ? trim($displayName) : null;
    }

    private static function isUniqueViolation(QueryException $exception): bool
    {
        return in_array((string) $exception->getCode(), ['23000', '23505'], true);
    }
}
