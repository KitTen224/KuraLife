<?php

namespace App\AI;

final readonly class TranslationRequest
{
    public function __construct(
        public string $privacyReviewStatus,
        /** @var list<AiDocumentPage> */
        public array $pages,
        public string $explanationLanguage,
        public ?string $clientBatchId = null,
    ) {}
}
