<?php

namespace App\Jobs;

use App\Support\NotificationDeliveryDispatchService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Bus\Queueable;

final class DispatchNotificationDeliveryJob implements ShouldQueue
{
    use Dispatchable, Queueable;

    public function __construct(public readonly string $deliveryId) {}

    public function handle(NotificationDeliveryDispatchService $dispatch): void
    {
        $dispatch->dispatchOne($this->deliveryId);
    }
}
