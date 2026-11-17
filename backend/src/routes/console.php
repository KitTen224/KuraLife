<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;
use App\Services\AnalysisSessionExpiryPurger;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('analysis-sessions:purge-expired {--limit=100}', function (AnalysisSessionExpiryPurger $purger): int {
    $purged = $purger->purgeDue((int) $this->option('limit'));
    $this->info("Purged {$purged} analysis session(s).");

    return 0;
})->purpose('Purge expired and terminal transient analysis sessions');

Schedule::command('analysis-sessions:purge-expired --limit=100')
    ->everyMinute()
    ->withoutOverlapping(5);
