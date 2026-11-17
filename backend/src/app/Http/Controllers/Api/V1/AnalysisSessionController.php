<?php

namespace App\Http\Controllers\Api\V1;

use App\Jobs\AnalyzeDocumentJob;
use App\Models\AnalysisSession;
use App\Services\AnalysisSessionCleanup;
use App\Support\AnalysisSessionPresenter;
use App\Support\ApiResponse;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Validator as LaravelValidator;
use Illuminate\Database\QueryException;
use Illuminate\Support\Str;
use Throwable;

final class AnalysisSessionController
{
    private const LANGUAGES = 'ja_simple,vi,my,ne,id,km';

    public function __construct(private readonly AnalysisSessionCleanup $cleanup) {}

    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'pages' => ['required', 'array', 'min:1', 'max:10'],
            'pages.*' => ['required', 'file', 'mimes:jpeg,png', 'max:5120'],
            'explanation_language' => ['required', 'in:'.self::LANGUAGES],
            'client_batch_id' => ['required', 'string', 'max:128'],
            'privacy_review_status' => ['required', 'in:required,confirmed,blocked'],
        ]);
        if ($validator->fails()) {
            return ApiResponse::error($request, 'VALIDATION_ERROR', 'The request could not be validated.', 422, $validator->errors()->toArray());
        }

        $pages = array_values($request->file('pages', []));
        $batchSize = array_sum(array_map(static fn (UploadedFile $page): int => (int) $page->getSize(), $pages));
        if ($batchSize > 30 * 1024 * 1024) {
            return ApiResponse::error($request, 'VALIDATION_ERROR', 'The request could not be validated.', 422, ['pages' => ['The total upload size must not exceed 30 MB.']]);
        }

        $privacy = (string) $request->input('privacy_review_status');
        if ($privacy !== 'confirmed') {
            $code = $privacy === 'blocked' ? 'PRIVACY_BLOCKED' : 'PRIVACY_REVIEW_REQUIRED';
            return ApiResponse::error($request, $code, 'The upload cannot be sent for analysis.', 422);
        }

        $now = CarbonImmutable::now();
        $ownerId = $request->user()->getKey();
        AnalysisSession::query()
            ->where('user_id', $ownerId)
            ->whereIn('status', ['queued', 'analyzing'])
            ->where('expires_at', '<=', $now)
            ->update(['status' => 'expired', 'updated_at' => $now]);

        if (AnalysisSession::query()->where('user_id', $ownerId)->whereIn('status', ['queued', 'analyzing'])->where('expires_at', '>', $now)->exists()) {
            return ApiResponse::error($request, 'ANALYSIS_ALREADY_RUNNING', 'An analysis session is already running.', 409);
        }

        $session = new AnalysisSession([
            'id' => (string) Str::uuid(),
            'user_id' => $request->user()->getKey(),
            'status' => 'queued',
            'privacy_review_status' => 'confirmed',
            'explanation_language' => $request->string('explanation_language')->toString(),
            'client_batch_id' => $request->string('client_batch_id')->toString(),
            'page_count' => count($pages),
            'expires_at' => $now->addMinutes(5),
        ]);

        try {
            DB::transaction(function () use ($session, $pages): void {
                $session->save();
                foreach ($pages as $index => $page) {
                    $key = sprintf('analysis-sessions/%s/page-%02d.%s', $session->getKey(), $index + 1, strtolower($page->extension()));
                    Storage::disk('local')->putFileAs('', $page, $key);
                    $session->pages()->create([
                        'id' => (string) Str::uuid(),
                        'page_no' => $index + 1,
                        'temporary_object_key' => $key,
                        'content_type' => (string) $page->getMimeType(),
                        'byte_size' => (int) $page->getSize(),
                        'expires_at' => $session->expires_at,
                    ]);
                }
            });
        } catch (QueryException $exception) {
            $message = strtolower($exception->getMessage());
            if (str_contains($message, 'client_batch_id')) {
                return ApiResponse::error($request, 'DUPLICATE_REQUEST', 'This batch has already been submitted.', 409);
            }
            if (str_contains($message, 'analysis_sessions_one_active_per_user')) {
                return ApiResponse::error($request, 'ANALYSIS_ALREADY_RUNNING', 'An analysis session is already running.', 409);
            }
            throw $exception;
        }

        AnalyzeDocumentJob::dispatch($session->getKey());

        return ApiResponse::success($request, [
            'analysis_session_id' => $session->getKey(),
            'status' => 'queued',
            'page_count' => $session->page_count,
            'retry_count' => 0,
            'expires_at' => $session->expires_at->toISOString(),
        ], 202);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $session = AnalysisSession::query()->where('user_id', $request->user()->getKey())->with('candidates')->whereKey($id)->first();
        if ($session === null) {
            return ApiResponse::error($request, 'RESOURCE_NOT_FOUND', 'The requested resource was not found.', 404);
        }
        if ($session->expires_at <= CarbonImmutable::now() || in_array($session->status, ['expired', 'cancelled'], true)) {
            if (!in_array($session->status, ['expired', 'cancelled'], true)) {
                $session->update(['status' => 'expired']);
            }
            return ApiResponse::error($request, 'ANALYSIS_EXPIRED', 'The analysis session has expired.', 410);
        }

        return ApiResponse::success($request, AnalysisSessionPresenter::present($session));
    }

    public function retry(Request $request, string $id): JsonResponse
    {
        $now = CarbonImmutable::now();
        $outcome = DB::transaction(function () use ($request, $id, $now): array {
            $session = AnalysisSession::query()
                ->where('user_id', $request->user()->getKey())
                ->whereKey($id)
                ->lockForUpdate()
                ->first();

            if ($session === null) return ['kind' => 'not_found'];
            if ($session->status === 'cancelled' || $session->expires_at <= $now) {
                if ($session->status !== 'cancelled') $session->update(['status' => 'expired']);
                return ['kind' => 'expired'];
            }
            if ($session->status === 'queued' || $session->status === 'analyzing') return ['kind' => 'active'];
            if ($session->status !== 'error') return ['kind' => 'not_retryable'];
            if ($session->retry_count >= 1) return ['kind' => 'exhausted'];

            $session->update([
                'status' => 'queued',
                'retry_count' => $session->retry_count + 1,
                'last_error_code' => null,
                'result_json' => null,
            ]);

            return ['kind' => 'accepted', 'session' => $session->fresh()];
        });

        if ($outcome['kind'] === 'not_found') return ApiResponse::error($request, 'RESOURCE_NOT_FOUND', 'The requested resource was not found.', 404);
        if ($outcome['kind'] === 'expired') return ApiResponse::error($request, 'ANALYSIS_EXPIRED', 'The analysis session has expired.', 410);
        if ($outcome['kind'] === 'active') return ApiResponse::error($request, 'ANALYSIS_ALREADY_RUNNING', 'An analysis session is already running.', 409);
        if ($outcome['kind'] === 'exhausted') return ApiResponse::error($request, 'AI_RETRY_EXHAUSTED', 'The allowed AI retry has already been used.', 409);
        if ($outcome['kind'] === 'not_retryable') return ApiResponse::error($request, 'ANALYSIS_NOT_RETRYABLE', 'This analysis session cannot be retried in its current state.', 409);

        /** @var AnalysisSession $session */
        $session = $outcome['session'];
        AnalyzeDocumentJob::dispatch($session->getKey());

        return ApiResponse::success($request, [
            'analysis_session_id' => $session->getKey(),
            'status' => 'queued',
            'page_count' => $session->page_count,
            'retry_count' => $session->retry_count,
            'expires_at' => $session->expires_at->toISOString(),
        ], 202);
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $now = CarbonImmutable::now();
        $outcome = DB::transaction(function () use ($request, $id, $now): array {
            $session = AnalysisSession::query()
                ->where('user_id', $request->user()->getKey())
                ->whereKey($id)
                ->lockForUpdate()
                ->first();

            if ($session === null) return ['kind' => 'not_found'];
            if ($session->status === 'cancelled') return ['kind' => 'cancelled', 'session' => $session];
            if ($session->status === 'expired' || $session->expires_at <= $now) {
                if ($session->status !== 'expired') $session->update(['status' => 'expired']);
                return ['kind' => 'expired'];
            }

            $session->update([
                'status' => 'cancelled',
                'result_json' => null,
                'last_error_code' => null,
            ]);
            return ['kind' => 'cancelled', 'session' => $session->fresh()];
        });

        if ($outcome['kind'] === 'not_found') return ApiResponse::error($request, 'RESOURCE_NOT_FOUND', 'The requested resource was not found.', 404);
        if ($outcome['kind'] === 'expired') return ApiResponse::error($request, 'ANALYSIS_EXPIRED', 'The analysis session has expired.', 410);

        /** @var AnalysisSession $session */
        $session = $outcome['session'];
        try {
            $this->cleanup->purge($session->getKey());
        } catch (Throwable) {
            Log::warning('Analysis transient cleanup deferred.', [
                'analysis_session_id' => $session->getKey(),
                'error_code' => 'ANALYSIS_STORAGE_CLEANUP_FAILED',
            ]);
        }
        return ApiResponse::success($request, [
            'analysis_session_id' => $session->getKey(),
            'status' => 'cancelled',
        ], 202);
    }
}
