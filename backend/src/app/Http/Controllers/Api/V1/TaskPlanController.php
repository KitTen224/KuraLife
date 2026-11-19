<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\TaskPlan;
use App\Models\Todo;
use App\Services\AiPaymentRecordService;
use App\Support\ApiResponse;
use App\Support\TaskPlanPresenter;
use App\Support\TodoNotificationPreferenceService;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

final class TaskPlanController
{
    private const DOCUMENT_TYPES = ['official_notice', 'payment_notice', 'residence_document', 'school_document', 'other', 'unknown'];

    public function store(Request $request, AiPaymentRecordService $aiPaymentRecords): JsonResponse
    {
        $idempotencyKey = trim((string) $request->header('Idempotency-Key'));
        if ($idempotencyKey === '' || strlen($idempotencyKey) > 128) {
            return ApiResponse::error($request, 'VALIDATION_ERROR', 'Idempotency-Key is required for task plan saves.', 422, [
                'Idempotency-Key' => ['Provide a non-empty key up to 128 characters.'],
            ]);
        }

        $existing = $request->user()->taskPlans()->with('todos')->where('idempotency_key', $idempotencyKey)->first();
        if ($existing !== null) {
            return ApiResponse::success($request, ['task_plan' => TaskPlanPresenter::detail($existing)], 200);
        }

        $validator = Validator::make($request->all(), [
            'title' => ['required', 'string', 'max:200'],
            'document_type_code' => ['required', 'string', 'in:'.implode(',', self::DOCUMENT_TYPES)],
            'document_importance_code' => ['required', 'string', 'exists:importance_levels,code'],
            'due_at' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'goal' => ['required', 'array'],
            'goal.title' => ['required', 'string', 'max:200'],
            'goal.action' => ['sometimes', 'nullable', 'string'],
            'goal.important_note' => ['sometimes', 'nullable', 'string'],
            'goal.category_code' => ['required', 'string', 'exists:categories,code'],
            'goal.importance_code' => ['required', 'string', 'exists:importance_levels,code'],
            'goal.due_at' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'goal.source_page_no' => ['required', 'integer', 'min:1', 'max:10'],
            'goal.amount_minor' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'goal.currency_code' => ['sometimes', 'nullable', 'string', 'size:3', 'regex:/^[A-Z]{3}$/'],
            'goal.billing_month' => ['sometimes', 'nullable', 'date_format:Y-m'],
            'goal.payment_detected' => ['sometimes', 'boolean'],
            'subtasks' => ['present', 'array', 'max:20'],
            'subtasks.*.candidate_key' => ['required', 'string', 'max:100'],
            'subtasks.*.title' => ['required', 'string', 'max:200'],
            'subtasks.*.action' => ['sometimes', 'nullable', 'string'],
            'subtasks.*.important_note' => ['sometimes', 'nullable', 'string'],
            'subtasks.*.category_code' => ['required', 'string', 'exists:categories,code'],
            'subtasks.*.importance_code' => ['required', 'string', 'exists:importance_levels,code'],
            'subtasks.*.due_at' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'subtasks.*.source_page_no' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:10'],
            'subtasks.*.amount_minor' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'subtasks.*.currency_code' => ['sometimes', 'nullable', 'string', 'size:3', 'regex:/^[A-Z]{3}$/'],
            'subtasks.*.billing_month' => ['sometimes', 'nullable', 'date_format:Y-m'],
            'subtasks.*.payment_detected' => ['sometimes', 'boolean'],
            'notification' => ['sometimes', 'array'],
            'notification.enabled' => ['required_with:notification', 'boolean'],
            'notification.lead_days' => ['sometimes', 'array', 'min:1', 'max:2'],
            'notification.lead_days.*' => ['integer', 'distinct', 'in:1,3,7'],
        ]);

        if ($validator->fails()) {
            return ApiResponse::error($request, 'VALIDATION_ERROR', 'The request could not be validated.', 422, $validator->errors()->toArray());
        }

        $data = $validator->validated();
        $businessErrors = $this->businessErrors($data);
        if ($businessErrors !== []) {
            return ApiResponse::error($request, 'VALIDATION_ERROR', 'The request could not be validated.', 422, $businessErrors);
        }

        $plan = DB::transaction(function () use ($request, $data, $idempotencyKey, $aiPaymentRecords): TaskPlan {
            $plan = $request->user()->taskPlans()->create([
                'title' => $data['title'],
                'document_type_code' => $data['document_type_code'],
                'document_importance_code' => $data['document_importance_code'],
                'due_at' => $data['due_at'] ?? null,
                'status_code' => 'open',
                'created_from' => 'ai_document',
                'idempotency_key' => $idempotencyKey,
            ]);

            $goal = $this->createTodo($plan, $data['goal'], 'goal', 0, null, $data['notification'] ?? null);
            $aiPaymentRecords->createForTodo($goal, $data['goal']);
            foreach ($data['subtasks'] as $index => $subtask) {
                $todo = $this->createTodo($plan, $subtask, 'subtask', $index + 1, $goal->getKey(), $data['notification'] ?? null);
                $aiPaymentRecords->createForTodo($todo, $subtask);
            }

            return $plan->load('todos');
        });

        return ApiResponse::success($request, ['task_plan' => TaskPlanPresenter::detail($plan)], 201);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $plan = $request->user()->taskPlans()->with('todos')->whereKey($id)->first();
        if ($plan === null) {
            return ApiResponse::error($request, 'RESOURCE_NOT_FOUND', 'The requested resource was not found.', 404);
        }

        return ApiResponse::success($request, ['task_plan' => TaskPlanPresenter::detail($plan)]);
    }

    private function createTodo(TaskPlan $plan, array $data, string $role, int $sortOrder, ?int $parentTodoId = null, ?array $notification = null): Todo
    {
        $todo = $plan->todos()->make($this->todoData($data, $role, $sortOrder, $parentTodoId));
        $todo->user_id = $plan->user_id;
        $todo->save();
        TodoNotificationPreferenceService::sync($todo, $notification);

        return $todo;
    }

    private function todoData(array $data, string $role, int $sortOrder, ?int $parentTodoId): array
    {
        return [
            'parent_todo_id' => $parentTodoId,
            'role' => $role,
            'sort_order' => $sortOrder,
            'source_page_no' => $data['source_page_no'] ?? null,
            'title' => $data['title'],
            'action' => $data['action'] ?? null,
            'important_note' => $data['important_note'] ?? null,
            'category_code' => $data['category_code'],
            'importance_code' => $data['importance_code'],
            'due_at' => $data['due_at'] ?? null,
            'amount_minor' => $data['amount_minor'] ?? null,
            'currency_code' => $data['currency_code'] ?? null,
            'status_code' => 'open',
            'created_from' => 'ai_document',
        ];
    }

    private function businessErrors(array $data): array
    {
        $errors = [];
        $planDue = $data['due_at'] ?? null;
        $goalDue = $data['goal']['due_at'] ?? null;
        $this->appendMoneyErrors($errors, 'goal', $data['goal']);
        if ($planDue !== $goalDue) {
            $errors['due_at'][] = 'Task plan and goal due_at must match.';
        }

        $today = CarbonImmutable::now('Asia/Tokyo')->toDateString();
        foreach ($data['subtasks'] as $index => $subtask) {
            $this->appendMoneyErrors($errors, "subtasks.$index", $subtask);
            $dueAt = $subtask['due_at'] ?? null;
            if ($dueAt === null) {
                continue;
            }
            if ($dueAt < $today) {
                $errors["subtasks.$index.due_at"][] = 'A subtask due_at cannot be before today.';
            }
            if ($planDue !== null && $dueAt > $planDue) {
                $errors["subtasks.$index.due_at"][] = 'A subtask due_at cannot be after the task plan due_at.';
            }
        }

        $candidateKeys = array_column($data['subtasks'], 'candidate_key');
        if (count($candidateKeys) !== count(array_unique($candidateKeys))) {
            $errors['subtasks'][] = 'candidate_key values must be unique within a task plan.';
        }

        return $errors;
    }

    private function appendMoneyErrors(array &$errors, string $path, array $data): void
    {
        $amount = $data['amount_minor'] ?? null;
        $currency = $data['currency_code'] ?? null;
        if (($amount === null) !== ($currency === null)) {
            $errors["$path.amount_minor"][] = 'amount_minor and currency_code must be provided together.';
            $errors["$path.currency_code"][] = 'currency_code and amount_minor must be provided together.';
        }
    }
}
