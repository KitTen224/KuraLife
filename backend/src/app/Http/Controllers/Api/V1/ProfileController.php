<?php

namespace App\Http\Controllers\Api\V1;

use App\Support\ApiResponse;
use App\Support\UserPresenter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

final class ProfileController
{
    public function show(Request $request): JsonResponse
    {
        return ApiResponse::success($request, ['user' => UserPresenter::summary($request->user())]);
    }

    public function update(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'display_name' => ['sometimes', 'nullable', 'string', 'max:80'],
        ]);

        if ($validator->fails()) {
            return ApiResponse::error($request, 'VALIDATION_ERROR', 'The request could not be validated.', 422, $validator->errors()->toArray());
        }

        if ($request->has('display_name')) {
            $value = $request->input('display_name');
            $request->user()->profile()->update([
                'display_name' => is_string($value) && trim($value) !== '' ? trim($value) : null,
            ]);
        }

        return ApiResponse::success($request, ['user' => UserPresenter::summary($request->user()->fresh('profile'))]);
    }
}
