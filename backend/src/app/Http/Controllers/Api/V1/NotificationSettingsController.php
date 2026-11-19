<?php

namespace App\Http\Controllers\Api\V1;

use App\Support\ApiResponse;
use App\Support\NotificationSettingsPresenter;
use App\Support\NotificationDeliveryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

final class NotificationSettingsController
{
    public function show(Request $request): JsonResponse
    {
        $setting = $request->user()->notificationSetting()->firstOrCreate([], [
            'app_notification_enabled' => true,
        ]);

        return ApiResponse::success($request, [
            'notification_settings' => NotificationSettingsPresenter::summary($setting),
        ]);
    }

    public function update(Request $request, NotificationDeliveryService $deliveries): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'app_notification_enabled' => ['required', 'boolean'],
        ]);

        if ($validator->fails()) {
            return ApiResponse::error($request, 'VALIDATION_ERROR', 'The request could not be validated.', 422, $validator->errors()->toArray());
        }

        $setting = $request->user()->notificationSetting()->updateOrCreate([], [
            'app_notification_enabled' => (bool) $validator->validated()['app_notification_enabled'],
        ]);
        if (!$setting->app_notification_enabled) {
            $deliveries->cancelForUser((int) $request->user()->getKey());
        }

        return ApiResponse::success($request, [
            'notification_settings' => NotificationSettingsPresenter::summary($setting),
        ]);
    }
}
