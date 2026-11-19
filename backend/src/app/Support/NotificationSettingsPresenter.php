<?php

namespace App\Support;

use App\Models\NotificationSetting;

final class NotificationSettingsPresenter
{
    /** @return array<string, mixed> */
    public static function summary(NotificationSetting $setting): array
    {
        return [
            'app_notification_enabled' => (bool) $setting->app_notification_enabled,
            'lead_days' => [3, 1],
            'time' => '09:00',
            'timezone' => 'Asia/Tokyo',
        ];
    }
}
