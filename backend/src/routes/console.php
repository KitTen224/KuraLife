<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;
use App\Services\AnalysisSessionExpiryPurger;
use App\Support\NotificationDeliveryService;
use App\Support\NotificationDeliveryDispatchService;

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

Artisan::command('notifications:generate {date?}', function (NotificationDeliveryService $deliveries): int {
    $date = $this->argument('date') ?? now('Asia/Tokyo')->toDateString();
    $created = $deliveries->generateForDate($date);
    $this->info("Queued {$created} notification delivery row(s).");

    return 0;
})->purpose('Generate queued notification deliveries without sending to a provider');

Schedule::command('notifications:generate')
    ->dailyAt('09:00')
    ->timezone('Asia/Tokyo')
    ->withoutOverlapping(5);

Artisan::command('notifications:dispatch {--limit=100}', function (NotificationDeliveryDispatchService $dispatch): int {
    $processed = $dispatch->dispatchDue((int) $this->option('limit'));
    $this->info("Processed {$processed} notification delivery row(s).");

    return 0;
})->purpose('Dispatch due notification deliveries through the mock provider');

Schedule::command('notifications:dispatch --limit=100')
    ->everyMinute()
    ->withoutOverlapping(5);
