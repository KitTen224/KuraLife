<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\PaymentRecord;
use App\Models\Todo;
use App\Support\ApiResponse;
use App\Support\PaymentPresenter;
use App\Support\TodoPresenter;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

final class DashboardController
{
    public function show(Request $request): JsonResponse
    {
        $validator = Validator::make($request->query(), [
            'billing_month' => ['sometimes', 'regex:/^\d{4}-(0[1-9]|1[0-2])$/'],
        ]);
        if ($validator->fails()) {
            return ApiResponse::error($request, 'VALIDATION_ERROR', 'The request could not be validated.', 422, $validator->errors()->toArray());
        }

        $now = CarbonImmutable::now('Asia/Tokyo');
        $today = $now->toDateString();
        $dueSoonEnd = $now->addDays(3)->toDateString();
        $user = $request->user();

        $openCount = (clone $user->todos()->where('status_code', 'open'))->count();
        $completedCount = (clone $user->todos()->where('status_code', 'completed'))->count();
        $overdueQuery = $user->todos()->where('status_code', 'open')->whereNotNull('due_at')->whereDate('due_at', '<', $today);
        $dueSoonQuery = $user->todos()->where('status_code', 'open')->whereBetween('due_at', [$today, $dueSoonEnd]);

        $upcoming = $user->todos()->where('status_code', 'open')->whereNotNull('due_at')->whereDate('due_at', '>=', $today)->orderBy('due_at')->orderBy('id')->limit(5)->get();
        $overdue = (clone $overdueQuery)->orderByDesc('due_at')->orderBy('id')->limit(5)->get();

        $month = (string) $request->query('billing_month', $now->format('Y-m'));
        $monthDate = $month.'-01';
        $payments = $user->paymentRecords()->whereDate('billing_month', $monthDate);
        $stateCounts = $payments->clone()->selectRaw('payment_state, COUNT(*) as aggregate')->groupBy('payment_state')->pluck('aggregate', 'payment_state');
        $currencyTotals = $payments->clone()->whereNotNull('amount_minor')->whereNotNull('currency_code')
            ->selectRaw('currency_code, SUM(amount_minor) as amount_minor, COUNT(*) as record_count')
            ->groupBy('currency_code')->orderBy('currency_code')->get()
            ->map(static fn ($row): array => [
                'currency_code' => $row->currency_code,
                'amount_minor' => (int) $row->amount_minor,
                'record_count' => (int) $row->record_count,
            ])->values()->all();

        return ApiResponse::success($request, [
            'priority_summary' => [
                'open_count' => $openCount,
                'completed_count' => $completedCount,
                'overdue_count' => $overdueQuery->count(),
                'due_soon_count' => $dueSoonQuery->count(),
            ],
            'todo_preview' => [
                'upcoming' => $upcoming->map(fn (Todo $todo): array => TodoPresenter::summary($todo))->values()->all(),
                'overdue' => $overdue->map(fn (Todo $todo): array => TodoPresenter::summary($todo))->values()->all(),
            ],
            'payment_summary' => [
                'billing_month' => $month,
                'record_count' => $payments->count(),
                'state_counts' => [
                    'unpaid' => (int) ($stateCounts['unpaid'] ?? 0),
                    'paid_by_user' => (int) ($stateCounts['paid_by_user'] ?? 0),
                    'unconfirmed' => (int) ($stateCounts['unconfirmed'] ?? 0),
                ],
                'totals_by_currency' => $currencyTotals,
            ],
        ]);
    }

    public function payments(Request $request): JsonResponse
    {
        return app(PaymentRecordController::class)->index($request);
    }
}
