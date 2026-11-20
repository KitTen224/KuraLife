<?php

namespace Tests\Feature;

use Illuminate\Console\Application as ArtisanApplication;
use Illuminate\Console\Scheduling\Schedule;
use Tests\TestCase;

class NotificationDispatchScheduleTest extends TestCase
{
    public function test_notification_dispatch_schedule_runs_every_minute_without_overlap(): void
    {
        $command = ArtisanApplication::formatCommandString('notifications:dispatch --limit=100');
        $events = array_values(array_filter(
            app(Schedule::class)->events(),
            static fn ($event): bool => $event->command === $command,
        ));

        self::assertCount(1, $events);
        self::assertSame('* * * * *', $events[0]->expression);
        self::assertTrue($events[0]->withoutOverlapping);
        self::assertSame(5, $events[0]->expiresAt);
    }
}
