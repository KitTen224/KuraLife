<?php

namespace App\AI;

final readonly class AiAnalysisResult
{
    public function __construct(public array $data) {}

    public function toArray(): array
    {
        return $this->data;
    }
}
