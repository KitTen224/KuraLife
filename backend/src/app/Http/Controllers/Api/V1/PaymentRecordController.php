<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\PaymentRecord;
use App\Models\Todo;
use App\Services\PaymentCompletionService;
use App\Support\ApiResponse;
use App\Support\PaymentPresenter;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Symfony\Component\HttpFoundation\Response;

final class PaymentRecordController
{
    private const STATES = ['unpaid', 'paid_by_user', 'unconfirmed'];

    public function index(Request $request): JsonResponse
    {
        $validator = Validator::make($request->query(), [
            'billing_month' => ['sometimes', 'nullable', 'regex:/^\d{4}-(0[1-9]|1[0-2])$|^unknown$/'],
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:20'],
        ]);
        if ($validator->fails()) {
            return $this->validationError($request, $validator);
        }

        $query = $request->user()->paymentRecords();
        $month = $request->query('billing_month');
        if ($month === 'unknown') {
            $query->whereNull('billing_month');
        } elseif (is_string($month) && $month !== '') {
            $query->whereDate('billing_month', $month.'-01');
        }

        if (DB::connection()->getDriverName() === 'pgsql') {
            $query->orderByRaw('due_at ASC NULLS LAST');
        } else {
            $query->orderByRaw('due_at IS NULL')->orderBy('due_at');
        }
        $page = $query->orderByDesc('issued_at')->orderBy('id')->paginate((int) $request->query('per_page', 20));

        return ApiResponse::success(
            $request,
            ['payment_records' => $page->getCollection()->map(fn (PaymentRecord $payment): array => PaymentPresenter::summary($payment))->values()->all()],
            200,
            [
                'current_page' => $page->currentPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
                'last_page' => $page->lastPage(),
                'billing_month' => $month,
            ],
        );
    }

    public function store(Request $request, PaymentCompletionService $paymentCompletion): JsonResponse
    {
        $data = $this->normalizeMonth($request->all());
        $validator = Validator::make($data, $this->rules(false));
        if ($validator->fails()) {
            return $this->validationError($request, $validator);
        }

        $data = $validator->validated();
        $data['payment_state'] ??= 'unpaid';
        $businessErrors = $this->businessErrors($data);
        if ($businessErrors !== []) {
            return $this->businessError($request, $businessErrors);
        }
        if (($notFound = $this->linkedTodoError($request, $data['todo_id'] ?? null)) !== null) {
            return $notFound;
        }
        if (($scheduleError = $this->linkedScheduleError($request, $data['payment_schedule_id'] ?? null, $data['category_code'] ?? null)) !== null) {
            return $scheduleError;
        }
        if (($duplicateError = $this->duplicateScheduleOccurrenceError($request, $data['payment_schedule_id'] ?? null, $data['billing_month'] ?? null)) !== null) {
            return $duplicateError;
        }

        $payment = DB::transaction(function () use ($request, $data, $paymentCompletion): PaymentRecord {
            $payment = $request->user()->paymentRecords()->create($data);
            if ($payment->payment_state === 'paid_by_user') {
                $paymentCompletion->markPaymentPaid($payment, (int) $request->user()->getKey());
            }

            return $payment->fresh();
        });

        return ApiResponse::success($request, ['payment_record' => PaymentPresenter::summary($payment)], 201);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $payment = $this->ownedPayment($request, $id);
        if ($payment === null) {
            return $this->notFound($request);
        }

        return ApiResponse::success($request, ['payment_record' => PaymentPresenter::summary($payment)]);
    }

    public function update(Request $request, int $id, PaymentCompletionService $paymentCompletion): JsonResponse
    {
        $payment = $this->ownedPayment($request, $id);
        if ($payment === null) {
            return $this->notFound($request);
        }

        $data = $this->normalizeMonth($request->all());
        $validator = Validator::make($data, $this->rules(true));
        if ($validator->fails()) {
            return $this->validationError($request, $validator);
        }

        $validated = $validator->validated();
        $merged = array_merge($payment->only([
            'record_title', 'category_code', 'billing_month', 'issued_at', 'due_at',
            'paid_at', 'payment_state', 'amount_minor', 'currency_code', 'todo_id', 'payment_schedule_id',
        ]), $validated);
        $merged['billing_month'] = $merged['billing_month'] instanceof \DateTimeInterface
            ? $merged['billing_month']->format('Y-m-d')
            : $merged['billing_month'];

        $businessErrors = $this->businessErrors($merged);
        if ($businessErrors !== []) {
            return $this->businessError($request, $businessErrors);
        }
        if (($notFound = $this->linkedTodoError($request, $merged['todo_id'] ?? null)) !== null) {
            return $notFound;
        }
        if (($scheduleError = $this->linkedScheduleError($request, $merged['payment_schedule_id'] ?? null, $merged['category_code'] ?? null)) !== null) {
            return $scheduleError;
        }
        if (($duplicateError = $this->duplicateScheduleOccurrenceError($request, $merged['payment_schedule_id'] ?? null, $merged['billing_month'] ?? null, $payment->getKey())) !== null) {
            return $duplicateError;
        }

        DB::transaction(function () use ($payment, $validated, $paymentCompletion, $request): void {
            $payment->update($validated);
            $payment->refresh();
            if ($payment->payment_state === 'paid_by_user') {
                $paymentCompletion->markPaymentPaid($payment, (int) $request->user()->getKey());
            }
        });

        return ApiResponse::success($request, ['payment_record' => PaymentPresenter::summary($payment->fresh())]);
    }

    public function destroy(Request $request, int $id): Response
    {
        $payment = $this->ownedPayment($request, $id);
        if ($payment === null) {
            return $this->notFound($request);
        }

        DB::transaction(fn (): ?bool => $payment->delete());

        return ApiResponse::noContent($request);
    }

    private function rules(bool $partial): array
    {
        $required = $partial ? 'sometimes' : 'required';

        return [
            'todo_id' => ['sometimes', 'nullable', 'integer'],
            'payment_schedule_id' => ['sometimes', 'nullable', 'integer'],
            'record_title' => [$required, 'string', 'max:200'],
            'category_code' => [$required, 'string', 'exists:categories,code'],
            'billing_month' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'issued_at' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'due_at' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'paid_at' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'payment_state' => [$required, 'in:'.implode(',', self::STATES)],
            'amount_minor' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'currency_code' => ['sometimes', 'nullable', 'string', 'size:3', 'regex:/^[A-Z]{3}$/'],
        ];
    }

    private function normalizeMonth(array $data): array
    {
        if (array_key_exists('billing_month', $data) && is_string($data['billing_month']) && preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $data['billing_month']) === 1) {
            $data['billing_month'] .= '-01';
        }

        return $data;
    }

    private function businessErrors(array $data): array
    {
        $errors = [];
        $amount = $data['amount_minor'] ?? null;
        $currency = $data['currency_code'] ?? null;
        if (($amount === null) !== ($currency === null)) {
            $errors['amount_minor'][] = 'amount_minor and currency_code must be provided together.';
            $errors['currency_code'][] = 'currency_code and amount_minor must be provided together.';
        }

        if (($data['payment_state'] ?? null) !== 'paid_by_user' && ($data['paid_at'] ?? null) !== null) {
            $errors['paid_at'][] = 'paid_at is only allowed for paid_by_user.';
        }

        $issued = $this->date($data['issued_at'] ?? null);
        $due = $this->date($data['due_at'] ?? null);
        $paid = $this->date($data['paid_at'] ?? null);
        if ($issued && $due && $due->lt($issued)) {
            $errors['due_at'][] = 'due_at must not be earlier than issued_at.';
        }
        if ($issued && $paid && $paid->lt($issued)) {
            $errors['paid_at'][] = 'paid_at must not be earlier than issued_at.';
        }

        return $errors;
    }

    private function linkedTodoError(Request $request, mixed $todoId): ?JsonResponse
    {
        if ($todoId === null) {
            return null;
        }

        $exists = $request->user()->todos()->whereKey($todoId)->exists();
        return $exists ? null : $this->notFound($request);
    }

    private function linkedScheduleError(Request $request, mixed $scheduleId, ?string $categoryCode): ?JsonResponse
    {
        if ($scheduleId === null) {
            return null;
        }

        $schedule = $request->user()->paymentSchedules()->whereKey($scheduleId)->first();
        if ($schedule === null) {
            return $this->notFound($request);
        }
        if ($categoryCode !== null && $schedule->category_code !== $categoryCode) {
            return $this->businessError($request, [
                'category_code' => ['category_code must match the linked payment schedule.'],
            ]);
        }

        return null;
    }

    private function duplicateScheduleOccurrenceError(Request $request, mixed $scheduleId, mixed $billingMonth, ?int $exceptId = null): ?JsonResponse
    {
        if ($scheduleId === null || $billingMonth === null) {
            return null;
        }

        $query = $request->user()->paymentRecords()
            ->where('payment_schedule_id', $scheduleId)
            ->whereDate('billing_month', $billingMonth);
        if ($exceptId !== null) {
            $query->where('payment_records.id', '!=', $exceptId);
        }
        if (!$query->exists()) {
            return null;
        }

        return $this->businessError($request, [
            'billing_month' => ['Only one payment occurrence is allowed per schedule and month.'],
        ]);
    }

    private function date(mixed $value): ?CarbonImmutable
    {
        if ($value instanceof \DateTimeInterface) {
            return CarbonImmutable::instance($value);
        }

        return is_string($value) && $value !== '' ? CarbonImmutable::createFromFormat('Y-m-d', $value) ?: null : null;
    }

    private function ownedPayment(Request $request, int $id): ?PaymentRecord
    {
        return $request->user()->paymentRecords()->whereKey($id)->first();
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
