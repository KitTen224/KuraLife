<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Tests\TestCase;

final class AuthProfileTest extends TestCase
{
    use RefreshDatabase;

    public function test_register_creates_user_profile_and_bearer_token_without_password_leak(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'email' => '  New.User@Example.COM ',
            'password' => 'correct-horse-battery-staple',
            'password_confirmation' => 'correct-horse-battery-staple',
            'display_name' => '  New User  ',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.user.email', 'new.user@example.com')
            ->assertJsonPath('data.user.display_name', 'New User')
            ->assertJsonPath('data.user.ui_language', 'auto')
            ->assertJsonPath('data.token_type', 'Bearer')
            ->assertJsonMissingPath('data.user.password')
            ->assertJsonMissingPath('data.user.password_hash');

        self::assertNotEmpty($response->json('data.access_token'));
        self::assertDatabaseHas('users', ['email_normalized' => 'new.user@example.com', 'account_status' => 'active']);
        self::assertDatabaseHas('user_profiles', ['display_name' => 'New User']);
        self::assertTrue(Hash::check('correct-horse-battery-staple', (string) User::firstOrFail()->password));
    }

    public function test_registration_validation_duplicate_email_and_optional_display_name(): void
    {
        $payload = [
            'email' => 'duplicate@example.com',
            'password' => 'correct-horse-battery-staple',
            'password_confirmation' => 'correct-horse-battery-staple',
        ];

        $this->postJson('/api/v1/auth/register', $payload)->assertCreated();
        $this->postJson('/api/v1/auth/register', [...$payload, 'display_name' => 'Other'])
            ->assertStatus(409)
            ->assertJsonPath('error.code', 'EMAIL_ALREADY_EXISTS');

        $this->postJson('/api/v1/auth/register', [
            'email' => 'invalid@example.com',
            'password' => 'short',
            'password_confirmation' => 'different',
            'display_name' => str_repeat('x', 81),
        ])->assertStatus(422)->assertJsonPath('error.code', 'VALIDATION_ERROR');

        $this->postJson('/api/v1/auth/register', [
            'email' => 'blank-name@example.com',
            'password' => 'correct-horse-battery-staple',
            'password_confirmation' => 'correct-horse-battery-staple',
            'display_name' => '   ',
        ])->assertCreated()->assertJsonPath('data.user.display_name', null);
    }

    public function test_login_hides_credential_existence_and_returns_token_for_valid_credentials(): void
    {
        $this->postJson('/api/v1/auth/register', [
            'email' => 'login@example.com',
            'password' => 'correct-horse-battery-staple',
            'password_confirmation' => 'correct-horse-battery-staple',
        ])->assertCreated();

        $this->postJson('/api/v1/auth/login', [
            'email' => 'login@example.com',
            'password' => 'wrong-password',
        ])->assertUnauthorized()
            ->assertJsonPath('error.code', 'INVALID_CREDENTIALS');

        $response = $this->postJson('/api/v1/auth/login', [
            'email' => 'LOGIN@EXAMPLE.COM',
            'password' => 'correct-horse-battery-staple',
        ]);

        $response->assertOk()->assertJsonPath('data.user.email', 'login@example.com');
        self::assertNotEmpty($response->json('data.access_token'));
    }

    public function test_authenticated_profile_update_and_logout_revoke_token(): void
    {
        $register = $this->postJson('/api/v1/auth/register', [
            'email' => 'profile@example.com',
            'password' => 'correct-horse-battery-staple',
            'password_confirmation' => 'correct-horse-battery-staple',
        ])->assertCreated();
        $token = (string) $register->json('data.access_token');

        $this->withToken($token)->getJson('/api/v1/me')
            ->assertOk()->assertJsonPath('data.user.display_name', null)->assertJsonPath('data.user.ui_language', 'auto');

        $this->withToken($token)->patchJson('/api/v1/me', ['display_name' => 'Updated Name'])
            ->assertOk()->assertJsonPath('data.user.display_name', 'Updated Name');

        $this->withToken($token)->patchJson('/api/v1/me', ['display_name' => '   '])
            ->assertOk()->assertJsonPath('data.user.display_name', null);

        $this->withToken($token)->patchJson('/api/v1/me', ['ui_language' => 'vi'])
            ->assertOk()->assertJsonPath('data.user.ui_language', 'vi')->assertJsonPath('data.user.display_name', null);
        self::assertDatabaseHas('user_profiles', ['ui_language' => 'vi']);
        $this->withToken($token)->patchJson('/api/v1/me', ['ui_language' => 'ja_simple'])->assertUnprocessable();

        $this->withToken($token)->postJson('/api/v1/auth/logout')->assertOk();
        self::assertDatabaseCount('personal_access_tokens', 0);
        $this->withToken($token)->getJson('/api/v1/auth/session')
            ->assertUnauthorized()->assertJsonPath('error.code', 'UNAUTHENTICATED');
    }

    public function test_missing_invalid_and_expired_tokens_are_rejected(): void
    {
        $this->getJson('/api/v1/me')->assertUnauthorized()->assertJsonPath('error.code', 'UNAUTHENTICATED');
        $this->withToken('not-a-real-token')->getJson('/api/v1/me')
            ->assertUnauthorized()->assertJsonPath('error.code', 'UNAUTHENTICATED');

        $user = User::factory()->create([
            'email_normalized' => 'expired@example.com',
            'account_status' => 'active',
        ]);
        $token = $user->createToken('mobile', ['*'], now()->subMinute())->plainTextToken;

        $this->withToken($token)->getJson('/api/v1/me')
            ->assertUnauthorized()->assertJsonPath('error.code', 'SESSION_EXPIRED');
    }

    public function test_login_rate_limit_counts_failed_credentials_only(): void
    {
        $email = 'rate-limit@example.com';
        $key = 'auth-login:'.hash('sha256', '127.0.0.1|'.$email);
        RateLimiter::clear($key);

        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->postJson('/api/v1/auth/login', ['email' => $email, 'password' => 'wrong-password'])
                ->assertUnauthorized();
        }

        $this->postJson('/api/v1/auth/login', ['email' => $email, 'password' => 'wrong-password'])
            ->assertStatus(429)
            ->assertJsonPath('error.code', 'AUTH_RATE_LIMITED');
    }
}
