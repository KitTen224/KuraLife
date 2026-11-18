<?php

namespace App\Support;

use App\Models\AnalysisSession;

final class AnalysisSessionPresenter
{
    public static function present(AnalysisSession $session): array
    {
        $data = [
            'analysis_session_id' => $session->getKey(),
            'status' => $session->status,
            'page_count' => $session->page_count,
            'retry_count' => $session->retry_count,
            'expires_at' => $session->expires_at?->toISOString(),
        ];

        if ($session->status === 'result') {
            $result = $session->result_json ?? [];
            $data['result'] = [
                'document_summary' => $result['document_summary'] ?? null,
                'document_language' => $result['document_language'] ?? null,
                'category' => $result['category'] ?? null,
                'importance' => $result['importance'] ?? null,
                'task_plan' => $result['task_plan'] ?? null,
                'next_steps' => $result['next_steps'] ?? [],
                'cautions' => $result['cautions'] ?? [],
                'warnings' => $result['warnings'] ?? [],
                'candidates' => $session->candidates->map(fn ($candidate): array => [
                    'candidate_key' => $candidate->candidate_key,
                    'role' => $candidate->role,
                    'parent_candidate_key' => $candidate->parent_candidate_key,
                    'sort_order' => $candidate->sort_order,
                    'title' => $candidate->title,
                    'action' => $candidate->action,
                    'important_note' => $candidate->important_note,
                    'category' => $candidate->category_code,
                    'importance' => $candidate->importance_code,
                    'due_at' => $candidate->due_at?->format('Y-m-d'),
                    'amount_minor' => $candidate->amount_minor,
                    'currency_code' => $candidate->currency_code,
                    'billing_month' => $candidate->billing_month,
                    'payment_detected' => $candidate->payment_detected,
                    'source_page_no' => $candidate->source_page_no,
                    'evidence' => $candidate->evidence,
                    'explanation' => $candidate->explanation,
                    'confidence' => $candidate->confidence,
                    'save_status' => $candidate->save_status,
                ])->values()->all(),
            ];
        }

        if ($session->status === 'error') {
            $data['error_code'] = $session->last_error_code;
        }

        return $data;
    }
}
