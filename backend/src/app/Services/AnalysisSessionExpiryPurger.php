<?php

namespace App\Services;

use App\Models\AnalysisSession;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

final class AnalysisSessionExpiryPurger
{
    public function __construct(private readonly AnalysisSessionCleanup $cleanup) {}

    public function purgeDue(int $limit = 100): int
    {
        $limit = max(1, min($limit, 500));
        $now = CarbonImmutable::now();
        $sessionIds = AnalysisSession::query()
            ->where(function ($query) use ($now): void {
                $query->where('expires_at', '<=', $now)->orWhereIn('status', ['cancelled', 'expired']);
            })
            ->orderBy('created_at')
            ->limit($limit)
            ->pluck('id');

        $purged = 0;
        foreach ($sessionIds as $sessionId) {
            if (!$this->terminalizeIfDue((string) $sessionId, $now)) continue;

            try {
                $this->cleanup->purge((string) $sessionId);
                $purged++;
            } catch (Throwable) {
                Log::warning('Analysis expiry cleanup deferred.', [
                    'analysis_session_id' => (string) $sessionId,
                    'error_code' => 'ANALYSIS_STORAGE_CLEANUP_FAILED',
                ]);
            }
        }

        return $purged;
    }

    private function terminalizeIfDue(string $sessionId, CarbonImmutable $now): bool
    {
        return DB::transaction(function () use ($sessionId, $now): bool {
            $session = AnalysisSession::query()->lockForUpdate()->find($sessionId);
            if ($session === null) return false;
            if (in_array($session->status, ['cancelled', 'expired'], true)) return true;
            if ($session->expires_at > $now) return false;

            $session->update(['status' => 'expired']);
            return true;
        });
    }
}
