<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\UserDevice;
use App\Support\ApiResponse;
use App\Support\UserDevicePresenter;
use App\Support\NotificationDeliveryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Symfony\Component\HttpFoundation\Response;

final class DeviceController
{
    public function store(Request $request, NotificationDeliveryService $deliveries): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'installation_key' => ['required', 'string', 'min:16', 'max:255'],
            'platform' => ['required', 'in:ios,android'],
            'os_permission_status' => ['required', 'in:granted,provisional,denied'],
            'push_token' => ['nullable', 'string', 'max:4096'],
        ]);

        if ($validator->fails()) {
            return $this->validationError($request, $validator);
        }

        $data = $validator->validated();
        if (in_array($data['os_permission_status'], ['granted', 'provisional'], true) && empty($data['push_token'])) {
            return ApiResponse::error($request, 'VALIDATION_ERROR', 'The request could not be validated.', 422, [
                'push_token' => ['push_token is required when OS permission is granted or provisional.'],
            ]);
        }

        $userId = (int) $request->user()->getKey();
        $installationHash = hash('sha256', $data['installation_key']);
        $permission = $data['os_permission_status'];
        $token = $permission === 'denied' ? null : ($data['push_token'] ?? null);
        $tokenHash = $token === null ? null : $this->tokenHash($token);

        $revokedDeviceIds = [];
        $device = DB::transaction(function () use ($data, $userId, $installationHash, $permission, $token, $tokenHash, &$revokedDeviceIds): UserDevice {
            if ($tokenHash !== null) {
                $revokedDeviceIds = UserDevice::query()
                    ->where('push_token_hash', $tokenHash)
                    ->whereNull('revoked_at')
                    ->where('user_id', '!=', $userId)
                    ->pluck('id')->all();
                UserDevice::query()->whereIn('id', $revokedDeviceIds)->update(['revoked_at' => now()]);
            }

            $device = UserDevice::query()->where('user_id', $userId)
                ->where('device_key_hash', $installationHash)->first();
            if ($device === null) {
                $device = new UserDevice(['user_id' => $userId, 'device_key_hash' => $installationHash]);
            }

            $device->fill([
                'platform' => $data['platform'],
                'push_token_encrypted' => $token === null ? null : Crypt::encryptString($token),
                'push_token_hash' => $tokenHash,
                'os_permission_status' => $permission,
                'token_updated_at' => $token === null ? null : now(),
                'last_seen_at' => now(),
                'revoked_at' => $permission === 'denied' ? now() : null,
            ]);
            $device->save();

            return $device;
        });
        foreach ($revokedDeviceIds as $revokedDeviceId) {
            $deliveries->cancelForDevice((int) $revokedDeviceId);
        }
        if ($permission === 'denied') {
            $deliveries->cancelForDevice((int) $device->getKey());
        }

        return ApiResponse::success($request, ['device' => UserDevicePresenter::summary($device)], 201);
    }

    public function destroy(Request $request, NotificationDeliveryService $deliveries, ?int $id = null): Response
    {
        $deviceId = $id ?? $request->input('device_id');
        $validator = Validator::make(['device_id' => $deviceId], ['device_id' => ['required', 'integer', 'min:1']]);
        if ($validator->fails()) {
            return $this->validationError($request, $validator);
        }

        $device = $request->user()->devices()->whereKey((int) $deviceId)->first();
        if ($device === null) {
            return ApiResponse::error($request, 'RESOURCE_NOT_FOUND', 'The requested resource was not found.', 404);
        }

        $device->update(['revoked_at' => now(), 'push_token_encrypted' => null, 'push_token_hash' => null]);
        $deliveries->cancelForDevice((int) $device->getKey());

        return ApiResponse::noContent($request);
    }

    private function tokenHash(string $token): string
    {
        return hash_hmac('sha256', $token, (string) config('app.key'));
    }

    private function validationError(Request $request, $validator): JsonResponse
    {
        return ApiResponse::error($request, 'VALIDATION_ERROR', 'The request could not be validated.', 422, $validator->errors()->toArray());
    }
}
