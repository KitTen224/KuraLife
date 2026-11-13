<?php

namespace App\AI;

use RuntimeException;

final class AiDocumentAnalyzerException extends RuntimeException
{
    public function __construct(public readonly string $errorCode, string $message = '')
    {
        parent::__construct($message !== '' ? $message : $errorCode);
    }
}
