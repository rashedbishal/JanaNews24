<?php

use App\Domains\Analytics\Actions\AggregateArticleViews;
use App\Domains\Editorial\Actions\PublishDueArticles;
use App\Domains\Notifications\Actions\NotifyCommentModerators;
use App\Domains\Notifications\Actions\NotifyOverdueReviews;
use Carbon\CarbonImmutable;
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

Artisan::command('analytics:aggregate', function (AggregateArticleViews $aggregator): void {
    $result = $aggregator->handle(CarbonImmutable::now('UTC')->subDay());
    $this->info("Aggregated {$result['aggregated']} article(s) and pruned {$result['pruned']} raw view(s).");
})->purpose('Aggregate the previous UTC day of article views and prune expired raw data');

Schedule::command('analytics:aggregate')
    ->dailyAt('01:00')
    ->timezone('Asia/Dhaka')
    ->withoutOverlapping();
