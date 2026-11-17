<?php

namespace App\Services;

use App\Models\AnalysisSession;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Throwable;

final class AnalysisSessionCleanup
{
    public function purge(string $sessionId): void
    {
        $session = AnalysisSession::query()->with('pages')->find($sessionId);
        if ($session === null) return;

        $disk = Storage::disk('local');
        foreach ($session->pages->pluck('temporary_object_key')->filter() as $objectKey) {
            try {
                if ($disk->delete((string) $objectKey) === false) {
                    throw new RuntimeException('ANALYSIS_STORAGE_CLEANUP_FAILED');
                }
            } catch (Throwable $exception) {
                throw new RuntimeException('ANALYSIS_STORAGE_CLEANUP_FAILED', 0, $exception);
            }
        }

        DB::transaction(function () use ($sessionId): void {
            $locked = AnalysisSession::query()->lockForUpdate()->find($sessionId);
            if ($locked === null) return;

            $locked->pages()->delete();
            $locked->candidates()->delete();
            $locked->delete();
        });
    }
}
