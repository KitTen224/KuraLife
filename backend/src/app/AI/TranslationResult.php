<?php

namespace App\AI;

final readonly class TranslationResult
{
    public function __construct(public array $data) {}

    public function toArray(): array
    {
        return $this->data;
    }
}
