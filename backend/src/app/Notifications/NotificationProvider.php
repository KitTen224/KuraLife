<?php

namespace App\Notifications;

use App\Models\NotificationDelivery;

interface NotificationProvider
{
    /** @param array{title: string, body: string, data: array{todo_id: int}} $payload */
    public function send(NotificationDelivery $delivery, array $payload, string $token): NotificationProviderResult;
}
