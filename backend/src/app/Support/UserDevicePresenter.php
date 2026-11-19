<?php

namespace App\Support;

use App\Models\UserDevice;

final class UserDevicePresenter
{
    /** @return array<string, mixed> */
    public static function summary(UserDevice $device): array
    {
        return [
            'device_id' => (int) $device->getKey(),
            'platform' => $device->platform,
            'os_permission_status' => $device->os_permission_status,
            'revoked_at' => $device->revoked_at?->toISOString(),
        ];
    }
}
