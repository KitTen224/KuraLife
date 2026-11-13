<?php

namespace App\AI;

interface AiDocumentAnalyzer
{
    public function analyze(AnalysisRequest $request): AiAnalysisResult;

    public function translate(TranslationRequest $request): TranslationResult;
}
