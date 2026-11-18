<?php

namespace Tests\Unit;

use App\AI\AiDocumentAnalyzerException;
use App\AI\AiDocumentPage;
use App\AI\AnalysisRequest;
use App\AI\GeminiDocumentAnalyzer;
use App\AI\TranslationRequest;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class GeminiDocumentAnalyzerTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        config()->set('services.gemini', [
            'mode' => 'real',
            'enabled' => true,
            'api_key' => 'test-secret',
            'model_id' => 'gemini-3.8-flash',
            'thinking_level' => 'low',
            'prompt_version' => 'kuralife-doc-v3',
            'timeout_seconds' => 60,
        ]);
    }

    public function test_request_shape_places_secret_in_header_and_preserves_page_order(): void
    {
        Http::fake(['https://generativelanguage.googleapis.com/*' => Http::response($this->providerResponse($this->validResult()), 200)]);

        (new GeminiDocumentAnalyzer())->analyze(new AnalysisRequest(
            privacyReviewStatus: 'confirmed',
            pages: [
                new AiDocumentPage(1, 'image/jpeg', base64_encode('page-one')),
                new AiDocumentPage(2, 'image/png', base64_encode('page-two')),
            ],
            explanationLanguage: 'vi',
            clientBatchId: 'batch-1',
            currentDate: '2026-11-13',
        ));

        Http::assertSent(function (Request $request): bool {
            $body = $request->data();
            $parts = $body['contents'][0]['parts'];

            return $request->header('x-goog-api-key')[0] === 'test-secret'
                && ! str_contains((string) $request->url(), 'test-secret')
                && ! str_contains(json_encode($body), 'test-secret')
                && $parts[1]['inlineData']['mimeType'] === 'image/jpeg'
                && base64_decode($parts[1]['inlineData']['data']) === 'page-one'
                && $parts[2]['inlineData']['mimeType'] === 'image/png'
                && base64_decode($parts[2]['inlineData']['data']) === 'page-two'
                && $body['generationConfig']['responseMimeType'] === 'application/json'
                && $body['generationConfig']['thinkingConfig']['thinkingLevel'] === 'low'
                && $body['generationConfig']['responseSchema']['properties']['schema_version']['enum'] === ['kuralife-ai-result-v2']
                && isset($body['generationConfig']['responseSchema']['properties']['task_plan'])
                && $body['generationConfig']['responseSchema']['required'] === [
                    'schema_version', 'document_summary', 'document_language', 'category', 'importance',
                    'task_plan', 'candidates', 'next_steps', 'cautions', 'warnings',
                ];
        });
    }

    public function test_privacy_review_is_rejected_before_provider_request(): void
    {
        Http::fake();

        $this->expectException(AiDocumentAnalyzerException::class);
        $this->expectExceptionMessage('PRIVACY_REVIEW_REQUIRED');

        try {
            (new GeminiDocumentAnalyzer())->analyze(new AnalysisRequest('required', [$this->page()], 'ja_simple'));
        } finally {
            Http::assertNothingSent();
        }
    }

    public function test_page_count_size_and_batch_limits_are_rejected_before_provider_request(): void
    {
        Http::fake();
        $largePage = new AiDocumentPage(1, 'image/jpeg', base64_encode('page'), 5 * 1024 * 1024 + 1);

        $this->expectExceptionMessage('AI_INVALID_REQUEST');
        try {
            (new GeminiDocumentAnalyzer())->analyze(new AnalysisRequest('confirmed', [$largePage], 'ja_simple'));
        } finally {
            Http::assertNothingSent();
        }
    }

    public function test_parser_accepts_current_v2_goal_and_subtask_contract(): void
    {
        Http::fake(['https://generativelanguage.googleapis.com/*' => Http::response($this->providerResponse($this->relatedResult()), 200)]);

        $result = (new GeminiDocumentAnalyzer())->analyze(new AnalysisRequest('confirmed', [$this->page(), $this->page(2)], 'ja_simple'));

        $this->assertSame('kuralife-ai-result-v2', $result->toArray()['schema_version']);
        $this->assertSame('goal-1', $result->toArray()['task_plan']['goal_candidate_key']);
    }

    public function test_parser_rejects_missing_or_non_boolean_payment_detected(): void
    {
        foreach ([null, 'false'] as $value) {
            $result = $this->relatedResult();
            unset($result['candidates'][0]['payment_detected']);
            if ($value !== null) {
                $result['candidates'][0]['payment_detected'] = $value;
            }
            Http::fake(['https://generativelanguage.googleapis.com/*' => Http::response($this->providerResponse($result), 200)]);

            try {
                (new GeminiDocumentAnalyzer())->analyze(new AnalysisRequest('confirmed', [$this->page()], 'ja_simple'));
                $this->fail('Expected invalid payment_detected to be rejected.');
            } catch (AiDocumentAnalyzerException $exception) {
                $this->assertSame('AI_INVALID_JSON', $exception->errorCode);
            }
        }
    }

    public function test_parser_rejects_markdown_fences_and_extra_text(): void
    {
        foreach ([
            "```json\n" . json_encode($this->validResult()) . "\n```",
            json_encode($this->validResult()) . " trailing text",
        ] as $providerText) {
            Http::fake(['https://generativelanguage.googleapis.com/*' => Http::response($this->providerResponseText($providerText), 200)]);

            try {
                (new GeminiDocumentAnalyzer())->analyze(new AnalysisRequest('confirmed', [$this->page()], 'ja_simple'));
                $this->fail('Expected invalid provider output to be rejected.');
            } catch (AiDocumentAnalyzerException $exception) {
                $this->assertSame('AI_INVALID_JSON', $exception->errorCode);
            }
        }
    }

    public function test_provider_rate_limit_maps_to_safe_error_without_payload(): void
    {
        Http::fake(['https://generativelanguage.googleapis.com/*' => Http::response(['error' => ['message' => 'secret provider detail']], 429)]);

        try {
            (new GeminiDocumentAnalyzer())->analyze(new AnalysisRequest('confirmed', [$this->page()], 'ja_simple'));
            $this->fail('Expected provider rate limit to fail.');
        } catch (AiDocumentAnalyzerException $exception) {
            $this->assertSame('AI_PROVIDER_RATE_LIMIT', $exception->errorCode);
            $this->assertStringNotContainsString('secret provider detail', $exception->getMessage());
        }
    }

    public function test_translation_requires_every_ordered_non_empty_page(): void
    {
        Http::fake(['https://generativelanguage.googleapis.com/*' => Http::response($this->providerResponse([
            'schema_version' => 'kuralife-translation-v1',
            'pages' => [['page_no' => 2, 'original_text' => '原文', 'translated_text' => 'translation']],
            'warnings' => [],
        ]), 200)]);

        $this->expectExceptionMessage('AI_INVALID_JSON');
        (new GeminiDocumentAnalyzer())->translate(new TranslationRequest('confirmed', [$this->page()], 'vi'));
    }

    private function page(int $pageNo = 1): AiDocumentPage
    {
        return new AiDocumentPage($pageNo, 'image/jpeg', base64_encode('page-' . $pageNo));
    }

    private function providerResponse(array $result): array
    {
        return $this->providerResponseText(json_encode($result));
    }

    private function providerResponseText(string $text): array
    {
        return ['candidates' => [['content' => ['parts' => [['text' => $text]]]]]];
    }

    private function validResult(): array
    {
        return [
            'schema_version' => 'kuralife-ai-result-v2',
            'document_summary' => 'summary',
            'document_language' => 'ja',
            'category' => 'administrative',
            'importance' => 'medium',
            'task_plan' => null,
            'candidates' => [],
            'next_steps' => [],
            'cautions' => [],
            'warnings' => [],
        ];
    }

    private function relatedResult(): array
    {
        return [
            'schema_version' => 'kuralife-ai-result-v2',
            'document_summary' => 'summary',
            'document_language' => 'ja',
            'category' => 'administrative',
            'importance' => 'high',
            'task_plan' => [
                'title' => 'Complete notice procedure',
                'document_type_code' => 'official_notice',
                'document_importance_code' => 'high',
                'due_date' => '2026-12-01',
                'goal_candidate_key' => 'goal-1',
            ],
            'candidates' => [
                [
                    'candidate_key' => 'goal-1',
                    'role' => 'goal',
                    'parent_candidate_key' => null,
                    'sort_order' => 0,
                    'title' => 'Complete notice procedure',
                    'action' => 'Complete the procedure',
                    'important_note' => null,
                    'category' => 'administrative',
                    'importance' => 'high',
                    'due_date' => '2026-12-01',
                    'amount_minor' => null,
                    'currency_code' => null,
                    'billing_month' => null,
                    'payment_detected' => false,
                    'source_page_nos' => [1],
                    'evidence' => 'Page one',
                    'explanation' => 'The notice asks for a procedure.',
                    'confidence' => 0.95,
                ],
                [
                    'candidate_key' => 'sub-1',
                    'role' => 'subtask',
                    'parent_candidate_key' => 'goal-1',
                    'sort_order' => 1,
                    'title' => 'Prepare the form',
                    'action' => 'Prepare the requested form',
                    'important_note' => 'Use the attached form.',
                    'category' => 'administrative',
                    'importance' => 'medium',
                    'due_date' => null,
                    'amount_minor' => null,
                    'currency_code' => null,
                    'billing_month' => null,
                    'payment_detected' => false,
                    'source_page_nos' => [2],
                    'evidence' => 'Page two',
                    'explanation' => 'The form is listed as a required step.',
                    'confidence' => 0.9,
                ],
            ],
            'next_steps' => [],
            'cautions' => [],
            'warnings' => [],
        ];
    }
}
