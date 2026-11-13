<?php

namespace App\AI;

use InvalidArgumentException;

final readonly class AiDocumentPage
{
    public int $sizeBytes;

    public function __construct(
        public int $pageNo,
        public string $mimeType,
        public string $base64Data,
        ?int $sizeBytes = null,
    ) {
        if ($pageNo < 1 || ! in_array($mimeType, ['image/jpeg', 'image/png'], true)) {
            throw new InvalidArgumentException('Invalid document page metadata.');
        }

        $decoded = base64_decode($base64Data, true);
        if ($decoded === false || $decoded === '') {
            throw new InvalidArgumentException('Document page data must be valid base64.');
        }

        $this->sizeBytes = $sizeBytes ?? strlen($decoded);
        if ($this->sizeBytes < 1) {
            throw new InvalidArgumentException('Document page data must not be empty.');
        }
    }

    public function inlineData(): array
    {
        return ['mimeType' => $this->mimeType, 'data' => $this->base64Data];
    }
}
