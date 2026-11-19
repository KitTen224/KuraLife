<?php

namespace App\Notifications;

use App\Models\NotificationDelivery;

final class MockNotificationProvider implements NotificationProvider
{
    /** @var list<NotificationProviderResult> */
    private array $outcomes = [];

    /** @var list<array{delivery_id: string, payload: array}> */
    private array $sent = [];

    public function queue(NotificationProviderResult ...$outcomes): void
    {
        $this->outcomes = [...$this->outcomes, ...$outcomes];
    }

    /** @return list<array{delivery_id: string, payload: array}> */
    public function sent(): array
    {
        return $this->sent;
    }

    public function send(NotificationDelivery $delivery, array $payload, string $token): NotificationProviderResult
    {
        $outcome = array_shift($this->outcomes) ?? NotificationProviderResult::accepted('mock-'.$delivery->getKey());
        if ($outcome->outcome === 'accepted') {
            $this->sent[] = ['delivery_id' => (string) $delivery->getKey(), 'payload' => $payload];
        }

        return $outcome;
    }
}
