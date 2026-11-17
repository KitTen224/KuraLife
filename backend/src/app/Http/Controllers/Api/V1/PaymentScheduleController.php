<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\PaymentSchedule;
use App\Support\ApiResponse;
use App\Support\PaymentSchedulePresenter;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Symfony\Component\HttpFoundation\Response;

final class PaymentScheduleController
{
    public function index(Request $request): JsonResponse
    {
        $schedules = $request->user()->paymentSchedules()
            ->with('paymentRecords')
            ->orderBy('start_month')
            ->orderBy('id')
            ->get()
            ->map(fn (PaymentSchedule $schedule): array => PaymentSchedulePresenter::summary($schedule))
            ->values()
            ->all();

        return ApiResponse::success($request, ['payment_schedules' => $schedules]);
    }

    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($this->normalizeMonths($request->all()), $this->rules(false));
        if ($validator->fails()) {
            return $this->validationError($request, $validator);
        }

        $data = $validator->validated();
        if (($businessErrors = $this->businessErrors($data)) !== []) {
            return $this->businessError($request, $businessErrors);
        }

        $schedule = DB::transaction(fn (): PaymentSchedule => $request->user()->paymentSchedules()->create($data));
        $schedule->load('paymentRecords');

        return ApiResponse::success($request, ['payment_schedule' => PaymentSchedulePresenter::summary($schedule)], 201);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $schedule = $this->ownedSchedule($request, $id);
        if ($schedule === null) {
            return $this->notFound($request);
        }

        $schedule->load('paymentRecords');
        return ApiResponse::success($request, ['payment_schedule' => PaymentSchedulePresenter::summary($schedule)]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $schedule = $this->ownedSchedule($request, $id);
        if ($schedule === null) {
            return $this->notFound($request);
        }

        $validator = Validator::make($this->normalizeMonths($request->all()), $this->rules(true));
        if ($validator->fails()) {
            return $this->validationError($request, $validator);
        }

        $data = array_merge($schedule->only([
            'schedule_title', 'category_code', 'payment_method', 'start_month', 'end_month',
        ]), $validator->validated());
        if (($businessErrors = $this->businessErrors($data)) !== []) {
            return $this->businessError($request, $businessErrors);
        }

        DB::transaction(function () use ($schedule, $validator): void {
            $schedule->update($validator->validated());
        });

        return ApiResponse::success($request, ['payment_schedule' => PaymentSchedulePresenter::summary($schedule->fresh())]);
    }

    public function destroy(Request $request, int $id): Response
    {
        $schedule = $this->ownedSchedule($request, $id);
        if ($schedule === null) {
            return $this->notFound($request);
        }

        DB::transaction(fn (): ?bool => $schedule->delete());

        return ApiResponse::noContent($request);
    }

    private function rules(bool $partial): array
    {
        $required = $partial ? 'sometimes' : 'required';

        return [
            'schedule_title' => [$required, 'string', 'max:200'],
            'category_code' => [$required, 'string', 'exists:categories,code'],
            'payment_method' => [$required, 'in:'.implode(',', PaymentSchedule::METHODS)],
            'start_month' => [$required, 'date_format:Y-m-d'],
            'end_month' => [$required, 'date_format:Y-m-d'],
        ];
    }

    private function normalizeMonths(array $data): array
    {
        foreach (['start_month', 'end_month'] as $field) {
            if (array_key_exists($field, $data) && is_string($data[$field]) && preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $data[$field]) === 1) {
                $data[$field] .= '-01';
            }
        }

        return $data;
    }

    private function businessErrors(array $data): array
    {
        $errors = [];
        $start = $this->month($data['start_month'] ?? null);
        $end = $this->month($data['end_month'] ?? null);

        if ($start === null || $start->day !== 1) {
            $errors['start_month'][] = 'start_month must be the first day of a month.';
        }
        if ($end === null || $end->day !== 1) {
            $errors['end_month'][] = 'end_month must be the first day of a month.';
        }
        if ($start !== null && $end !== null && $end->lt($start)) {
            $errors['end_month'][] = 'end_month must not be earlier than start_month.';
        }

        return $errors;
    }

    private function month(mixed $value): ?CarbonImmutable
    {
        if ($value instanceof \DateTimeInterface) {
            return CarbonImmutable::instance($value);
        }

        return is_string($value) && $value !== ''
            ? CarbonImmutable::createFromFormat('Y-m-d', $value) ?: null
            : null;
    }

    private function ownedSchedule(Request $request, int $id): ?PaymentSchedule
    {
        return $request->user()->paymentSchedules()->whereKey($id)->first();
    }

    private function validationError(Request $request, $validator): JsonResponse
    {
        return ApiResponse::error($request, 'VALIDATION_ERROR', 'The request could not be validated.', 422, $validator->errors()->toArray());
    }

    private function businessError(Request $request, array $errors): JsonResponse
    {
        return ApiResponse::error($request, 'VALIDATION_ERROR', 'The request could not be validated.', 422, $errors);
    }

    private function notFound(Request $request): JsonResponse
    {
        return ApiResponse::error($request, 'RESOURCE_NOT_FOUND', 'The requested resource was not found.', 404);
    }
}
