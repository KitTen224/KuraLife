<?php

namespace App\Http\Controllers\Api\V1;

use App\Jobs\AnalyzeDocumentJob;
use App\Models\AnalysisSession;
use App\Support\AnalysisSessionPresenter;
use App\Support\ApiResponse;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Validator as LaravelValidator;
use Illuminate\Database\QueryException;
use Illuminate\Support\Str;

final class AnalysisSessionController
{
    private const LANGUAGES = 'ja_simple,vi,my,ne,id,km';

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
}
