<?php

namespace App\Support;

use App\Models\User;

final class UserPresenter
{
    /** @return array<string, mixed> */
    public static function summary(User $user): array
    {
        $profile = $user->relationLoaded('profile') ? $user->profile : $user->profile()->first();

        return [
            'user_id' => (string) $user->getKey(),
            'email' => $user->email,
            'display_name' => $profile?->display_name,
            'ui_language' => $profile?->ui_language ?? 'auto',
            'account_status' => $user->account_status,
        ];
    }
}
