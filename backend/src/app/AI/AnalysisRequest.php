<?php

namespace App\AI;

final readonly class AnalysisRequest
{
    public function __construct(
        public string $privacyReviewStatus,
        /** @var list<AiDocumentPage> */
        public array $pages,
        public string $explanationLanguage,
        public ?string $clientBatchId = null,
        public ?string $currentDate = null,
    ) {}
}
