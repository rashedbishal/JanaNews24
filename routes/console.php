<?php

use App\Domains\Editorial\Actions\PublishDueArticles;
use App\Domains\Notifications\Actions\NotifyCommentModerators;
use App\Domains\Notifications\Actions\NotifyOverdueReviews;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('articles:publish-due', function (PublishDueArticles $publisher): void {
    $count = $publisher->handle();
    $this->info("Published {$count} scheduled article(s).");
})->purpose('Publish approved articles whose scheduled time has arrived');

Schedule::command('articles:publish-due')->everyMinute()->withoutOverlapping();

Artisan::command('reviews:notify-overdue', function (NotifyOverdueReviews $notifier): void {
    $count = $notifier->handle();
    $this->info("Notified editors about {$count} overdue review(s).");
})->purpose('Notify senior editors about overdue article reviews');

Schedule::command('reviews:notify-overdue')->hourly()->withoutOverlapping();

Artisan::command('comments:notify-moderators', function (NotifyCommentModerators $notifier): void {
    $count = $notifier->handle();
    $this->info("Notified moderators about {$count} pending comment(s).");
})->purpose('Batch notifications for pending comments');

Schedule::command('comments:notify-moderators')->everyFifteenMinutes()->withoutOverlapping();
