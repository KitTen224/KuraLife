<?php

namespace App\Notifications;

final readonly class NotificationProviderResult
{
    private function __construct(
        public string $outcome,
        public ?string $messageId = null,
        public ?string $errorCode = null,
        public ?int $retryAfterSeconds = null,
    ) {}

    public static function accepted(string $messageId): self
    {
        return new self('accepted', $messageId);
    }

    public static function temporary(string $errorCode = 'temporary_error', ?int $retryAfterSeconds = null): self
    {
        return new self('temporary_error', null, $errorCode, $retryAfterSeconds);
    }

    public static function permanent(string $errorCode = 'permanent_error'): self
    {
        return new self('permanent_error', null, $errorCode);
    }

    public static function invalidToken(): self
    {
        return new self('invalid_token', null, 'invalid_token');
    }

    public static function unknown(string $errorCode = 'provider_timeout'): self
    {
        return new self('unknown', null, $errorCode);
    }
}
