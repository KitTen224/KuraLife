<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\PaymentRecord;
use App\Models\Todo;
use App\Services\AiPaymentRecordService;
use App\Services\PaymentCompletionService;
use App\Support\ApiResponse;
use App\Support\TodoPresenter;
use App\Support\TodoNotificationPreferenceService;
use App\Support\NotificationDeliveryService;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

final class TodoController
{
    public function index(Request $request): JsonResponse
    {
        $validator = Validator::make($request->query(), [
            'view' => ['sometimes', 'in:all,overdue,due_soon,completed'],
            'sort' => ['sometimes', 'in:due_at_asc,importance_desc,created_at_desc'],
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:20'],
        ]);

        if ($validator->fails()) {
            return $this->validationError($request, $validator);
        }

        $today = CarbonImmutable::now('Asia/Tokyo')->toDateString();
        $dueSoonEnd = CarbonImmutable::now('Asia/Tokyo')->addDays(3)->toDateString();
        $view = (string) $request->query('view', 'all');
        $query = $request->user()->todos();

        if ($view === 'completed') {
            $query->where('status_code', 'completed');
        } else {
            $query->where('status_code', 'open');
            if ($view === 'overdue') {
                $query->whereNotNull('due_at')->whereDate('due_at', '<', $today);
            } elseif ($view === 'due_soon') {
                $query->whereBetween('due_at', [$today, $dueSoonEnd]);
            }
        }

        $this->applySort($query, (string) $request->query('sort', 'due_at_asc'));
        $page = $query->paginate((int) $request->query('per_page', 20));

        return ApiResponse::success(
            $request,
            ['todos' => $page->getCollection()->map(fn (Todo $todo): array => TodoPresenter::summary($todo))->values()->all()],
            200,
            [
                'current_page' => $page->currentPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
                'last_page' => $page->lastPage(),
                'view' => $view,
            ],
        );
    }

    public function store(Request $request, AiPaymentRecordService $aiPaymentRecords): JsonResponse
    {
        $data = $request->all();
        $validator = Validator::make($data, $this->writeRules(false));
        if ($validator->fails()) {
            return $this->validationError($request, $validator);
        }

        $data = $validator->validated();
        $businessErrors = $this->businessErrors($data);
        if ($businessErrors !== []) {
            return ApiResponse::error($request, 'VALIDATION_ERROR', 'The request could not be validated.', 422, $businessErrors);
        }

        $payment = null;
        $todo = DB::transaction(function () use ($request, $data, $aiPaymentRecords, &$payment): Todo {
            $todo = $request->user()->todos()->create([
                'title' => $data['title'],
                'action' => $data['action'] ?? null,
                'category_code' => $data['category_code'] ?? 'unknown',
                'importance_code' => $data['importance_code'] ?? 'unknown',
                'due_at' => $data['due_at'] ?? null,
                'amount_minor' => $data['amount_minor'] ?? null,
                'currency_code' => $data['currency_code'] ?? null,
                'status_code' => 'open',
                'created_from' => 'manual',
            ]);
            TodoNotificationPreferenceService::sync($todo, $data['notification'] ?? null);
            $payment = $aiPaymentRecords->createForTodo($todo, $data);
            $this->event($todo, $request, 'created');

            return $todo;
        });

        return ApiResponse::success($request, [
            'todo' => TodoPresenter::summary($todo),
            'payment_record_id' => $payment?->getKey(),
        ], 201);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $todo = $this->ownedTodo($request, $id);
        if ($todo === null) {
            return $this->notFound($request);
        }

        return ApiResponse::success($request, ['todo' => TodoPresenter::detail($todo)]);
    }

    public function update(Request $request, int $id, NotificationDeliveryService $deliveries): JsonResponse
    {
        $todo = $this->ownedTodo($request, $id);
        if ($todo === null) {
            return $this->notFound($request);
        }

        $validator = Validator::make($request->all(), $this->writeRules(true));
        if ($validator->fails()) {
            return $this->validationError($request, $validator);
        }

        $data = $validator->validated();
        $businessErrors = $this->businessErrors(array_merge($todo->only([
            'amount_minor', 'currency_code',
        ]), $data));
        if ($businessErrors !== []) {
            return ApiResponse::error($request, 'VALIDATION_ERROR', 'The request could not be validated.', 422, $businessErrors);
        }

        $dueChanged = array_key_exists('due_at', $data) && (string) $todo->due_at?->toDateString() !== (string) ($data['due_at'] ?? null);
        $notificationChanged = array_key_exists('notification', $data);
        DB::transaction(function () use ($todo, $data, $request, $deliveries, $dueChanged, $notificationChanged): void {
            $notification = $data['notification'] ?? null;
            unset($data['notification']);
            $todo->fill($data);
            $todo->save();
            if ($dueChanged || $notificationChanged) {
                $deliveries->cancelForTodo((int) $todo->getKey());
            }
            TodoNotificationPreferenceService::sync($todo, $notification);
            $this->event($todo, $request, 'updated');
        });

        return ApiResponse::success($request, ['todo' => TodoPresenter::summary($todo->fresh())]);
    }

    public function complete(Request $request, int $id, PaymentCompletionService $paymentCompletion, NotificationDeliveryService $deliveries): JsonResponse
    {
        $todo = $this->ownedTodo($request, $id);
        if ($todo === null) {
            return $this->notFound($request);
        }

        DB::transaction(function () use ($todo, $request, $paymentCompletion, $deliveries): void {
            $paymentCompletion->completeTodo($todo, (int) $request->user()->getKey());
            $deliveries->cancelForTodo((int) $todo->getKey());
        });

        return ApiResponse::success($request, ['todo' => TodoPresenter::summary($todo->fresh())]);
    }

    public function destroy(Request $request, int $id, NotificationDeliveryService $deliveries): JsonResponse
    {
        $todo = $this->ownedTodo($request, $id);
        if ($todo === null) {
            return $this->notFound($request);
        }

        DB::transaction(function () use ($todo, $request, $deliveries): void {
            $deliveries->cancelForTodo((int) $todo->getKey());
            $todo->update(['status_code' => 'deleted']);
            $todo->delete();
            PaymentRecord::query()->where('user_id', $request->user()->getKey())->where('todo_id', $todo->getKey())->update(['todo_id' => null]);
            $this->event($todo, $request, 'deleted');
        });

        return ApiResponse::success($request, ['deleted' => true]);
    }

    private function writeRules(bool $partial): array
    {
        $required = $partial ? 'sometimes' : 'required';

        return [
            'title' => [$required, 'string', 'max:200'],
            'action' => ['sometimes', 'nullable', 'string'],
            'category_code' => ['sometimes', 'string', 'exists:categories,code'],
            'importance_code' => ['sometimes', 'string', 'exists:importance_levels,code'],
            'due_at' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'amount_minor' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'currency_code' => ['sometimes', 'nullable', 'string', 'size:3', 'regex:/^[A-Z]{3}$/'],
            'billing_month' => ['sometimes', 'nullable', 'date_format:Y-m'],
            'payment_detected' => ['sometimes', 'boolean'],
            'notification' => ['sometimes', 'array'],
            'notification.enabled' => ['required_with:notification', 'boolean'],
            'notification.lead_days' => ['sometimes', 'array', 'min:1', 'max:2'],
            'notification.lead_days.*' => ['integer', 'distinct', 'in:1,3,7'],
        ];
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

        return $errors;
    }

    private function applySort(Builder|HasMany $query, string $sort): void
    {
        if ($sort === 'importance_desc') {
            $query->orderByRaw("CASE importance_code WHEN 'high' THEN 3 WHEN 'medium' THEN 2 WHEN 'low' THEN 1 ELSE 0 END DESC")->orderBy('created_at', 'desc');
        } elseif ($sort === 'created_at_desc') {
            $query->orderByDesc('created_at');
        } else {
            if (DB::connection()->getDriverName() === 'pgsql') {
                $query->orderByRaw('due_at ASC NULLS LAST');
            } else {
                $query->orderByRaw('due_at IS NULL')->orderBy('due_at');
            }
            $query->orderByDesc('created_at');
        }
    }

    private function event(Todo $todo, Request $request, string $type): void
    {
        $todo->events()->create([
            'user_id' => $request->user()->getKey(),
            'event_type' => $type,
            'event_at' => now(),
        ]);
    }

    private function ownedTodo(Request $request, int $id): ?Todo
    {
        return $request->user()->todos()->whereKey($id)->first();
    }

    private function notFound(Request $request): JsonResponse
    {
        return ApiResponse::error($request, 'RESOURCE_NOT_FOUND', 'The requested resource was not found.', 404);
    }

    private function validationError(Request $request, $validator): JsonResponse
    {
        return ApiResponse::error($request, 'VALIDATION_ERROR', 'The request could not be validated.', 422, $validator->errors()->toArray());
    }
}
