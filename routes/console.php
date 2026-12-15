<?php

use App\Domains\Analytics\Actions\AggregateArticleViews;
use App\Domains\Editorial\Actions\PublishDueArticles;
use App\Domains\Identity\Actions\ResetStaffTwoFactor;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Actions\ConvertLegacyMediaToWebp;
use App\Domains\Notifications\Actions\NotifyCommentModerators;
use App\Domains\Readers\Models\ReaderVerificationCode;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('jananews:reset-2fa {identifier}', function (ResetStaffTwoFactor $resetter): int {
    $identifierArgument = $this->argument('identifier');
    if (! is_string($identifierArgument)) {
        $this->error('A valid email or phone identifier is required.');

        return 1;
    }
    $identifier = trim($identifierArgument);
    $user = User::query()
        ->where(static function ($query) use ($identifier): void {
            $query->where('email', $identifier)->orWhere('phone', $identifier);
        })
        ->first();

    if (! $user instanceof User) {
        $this->error("Staff user not found for [{$identifier}].");

        return 1;
    }

    $resetter->handle($user);
    $this->info("Two-factor authentication was reset for {$user->name}.");

    return 0;
})->purpose('Reset a staff user TOTP authenticator and recovery codes');

Artisan::command('readers:prune-codes', function (): void {
    $threshold = now()->subDays(7);
    $count = ReaderVerificationCode::query()
        ->where(static function ($query) use ($threshold): void {
            $query->where(static function ($query) use ($threshold): void {
                $query->whereNotNull('consumed_at')->where('consumed_at', '<', $threshold);
            })->orWhere('expires_at', '<', $threshold);
        })
        ->delete();

    $this->info("Pruned {$count} reader verification code row(s).");
})->purpose('Prune old consumed or expired reader verification codes');

Schedule::command('readers:prune-codes')
    ->dailyAt('02:00')
    ->timezone('Asia/Dhaka')
    ->withoutOverlapping();

Artisan::command('articles:publish-due', function (PublishDueArticles $publisher): void {
    $count = $publisher->handle();
    $this->info("Published {$count} scheduled article(s).");
})->purpose('Publish scheduled articles whose go-live time has arrived');

Schedule::command('articles:publish-due')->everyMinute()->withoutOverlapping();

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

Artisan::command('media:convert-legacy-webp {--apply}', function (
    ConvertLegacyMediaToWebp $converter,
): void {
    $apply = (bool) $this->option('apply');
    $count = $converter->handle($apply);

    if ($apply) {
        $this->info("Converted {$count} legacy image(s) to WebP. Original files were retained.");

        return;
    }

    $this->info("{$count} legacy image(s) need conversion. No data or files were changed; pass --apply to convert.");
})->purpose('Safely convert legacy image media to WebP; dry-run unless --apply is supplied');
