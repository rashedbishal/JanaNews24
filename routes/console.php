<?php

use App\Domains\Analytics\Actions\AggregateArticleViews;
use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Editorial\Actions\PublishDueArticles;
use App\Domains\Engagement\Models\NewsletterSubscriber;
use App\Domains\Identity\Enums\StaffRole;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Actions\ConvertLegacyMediaToWebp;
use App\Domains\Media\Actions\PruneMediaUploadSessions;
use App\Domains\Media\Actions\PurgeJpegVariants;
use App\Domains\Media\Actions\ReportMediaOrphans;
use App\Domains\Notifications\Actions\NotifyCommentModerators;
use App\Domains\Taxonomy\Actions\RepairSystemViewCategories;
use Carbon\CarbonImmutable;
use Illuminate\Console\Command;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schedule;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rules\Password;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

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

Artisan::command('categories:repair-system-views {--dry-run} {--apply}', function (
    RepairSystemViewCategories $repair,
): void {
    $apply = (bool) $this->option('apply');
    $result = $repair->handle($apply);

    if ($result['missing'] === [] && $result['mismatched'] === []) {
        $this->info('All 5 system-view categories are present and valid.');
    } else {
        foreach ($result['missing'] as $routeKey) {
            $verb = $apply ? 'Recreated' : 'Missing';
            $this->warn("{$verb} system-view category: {$routeKey}");
        }

        foreach ($result['mismatched'] as $item) {
            $verb = $apply ? 'Repaired' : 'Mismatched';
            $this->warn("{$verb} category #{$item['id']} ({$item['slug']}): ".implode('; ', $item['reasons']));
        }
    }

    if ($result['broken_sections'] === []) {
        $this->info('No homepage category sections are missing a source category.');
    } else {
        foreach ($result['broken_sections'] as $section) {
            $categoryId = $section['source_category_id'] === null ? 'null' : (string) $section['source_category_id'];
            $this->warn("Broken homepage section #{$section['id']} ({$section['slug']} — {$section['name']}): source_category_id={$categoryId}");
        }
    }

    if ($apply) {
        $this->info("Summary: created {$result['created']}, repaired {$result['repaired']}.");
    } else {
        $this->info('Dry-run complete. No data was changed; pass --apply to repair system-view categories.');
    }
})->purpose('Report and optionally repair missing or altered system-view categories; dry-run by default');

Artisan::command('media:prune-uploads {--failed-only}', function (
    PruneMediaUploadSessions $pruner,
): void {
    $result = $pruner->handle((bool) $this->option('failed-only'));
    $this->info("Removed {$result['sessions']} upload session(s) and {$result['directories']} orphan directory(ies).");
})->purpose('Remove expired and failed private media upload sessions');

Schedule::command('media:prune-uploads')
    ->daily()
    ->withoutOverlapping();

Schedule::command('media:prune-uploads --failed-only')
    ->hourly()
    ->withoutOverlapping();

Artisan::command('newsletter:prune-pending', function (): void {
    $cutoff = now()->subDays((int) config('newsletter.pending_prune_grace_days', 30));
    $deleted = NewsletterSubscriber::query()
        ->whereNull('confirmed_at')
        ->whereNotNull('confirmation_expires_at')
        ->where('confirmation_expires_at', '<', $cutoff)
        ->delete();

    $this->info("Pruned {$deleted} expired pending newsletter subscriber(s).");
})->purpose('Delete subscribers whose expired confirmation links have been stale beyond the retention period');

Schedule::command('newsletter:prune-pending')
    ->daily()
    ->withoutOverlapping();

Artisan::command('media:purge-jpeg-variants {--dry-run} {--apply}', function (
    PurgeJpegVariants $purger,
): void {
    $apply = (bool) $this->option('apply') && ! (bool) $this->option('dry-run');
    $result = $purger->handle($apply);

    $this->info("JPEG variant candidates: {$result['candidates']}.");
    $this->info("Skipped unsafe paths: {$result['skipped']}.");

    if ($apply) {
        $this->info("Removed {$result['removed']} JPEG variant key(s) and {$result['deleted_files']} file(s).");

        return;
    }

    $this->info('Dry-run complete. No data or files were changed; pass --apply to purge.');
})->purpose('Remove legacy JPEG variant keys and files; dry-run unless --apply is supplied');

Artisan::command('media:report-orphans', function (
    ReportMediaOrphans $reporter,
): void {
    $result = $reporter->handle();

    $this->table(
        ['ID', 'Article', 'Media', 'External video', 'Deleted media', 'Deleted video'],
        array_map(static fn (array $row): array => [
            $row['id'],
            $row['article_id'],
            $row['media_id'] ?? '',
            $row['external_video_id'] ?? '',
            $row['deleted_media'] ? 'yes' : 'no',
            $row['deleted_video'] ? 'yes' : 'no',
        ], $result['article_media']),
    );

    $this->table(
        ['Upload ID', 'User', 'Media'],
        array_map(static fn (array $row): array => [
            $row['id'],
            $row['user_id'],
            $row['media_id'],
        ], $result['completed_upload_sessions']),
    );

    $this->info(
        'Found '.count($result['article_media']).' article_media orphan(s) and '
        .count($result['completed_upload_sessions']).' completed upload session orphan(s).',
    );
})->purpose('Report soft-deleted media references without changing data');

Artisan::command('admin:bootstrap-super-admin', function (AuditLogger $auditLogger): int {
    $name = trim((string) $this->ask('Name'));
    $email = trim((string) $this->ask('Email (optional)'));
    $phone = trim((string) $this->ask('Phone (optional)'));
    $password = (string) $this->secret('Password (minimum 12 characters)');
    $passwordConfirmation = (string) $this->secret('Confirm password');

    $input = [
        'name' => $name,
        'email' => $email !== '' ? $email : null,
        'phone' => $phone !== '' ? $phone : null,
        'password' => $password,
        'password_confirmation' => $passwordConfirmation,
    ];
    $validator = Validator::make($input, [
        'name' => ['required', 'string', 'max:150'],
        'email' => ['nullable', 'required_without:phone', 'email', 'max:191', 'unique:users,email'],
        'phone' => ['nullable', 'required_without:email', 'string', 'max:20', 'unique:users,phone'],
        'password' => [
            'required',
            'string',
            'confirmed',
            Password::min(12)->mixedCase()->letters()->numbers()->symbols(),
        ],
    ]);

    if ($validator->fails()) {
        $this->error($validator->errors()->first());

        return Command::FAILURE;
    }

    $user = DB::transaction(function () use ($auditLogger, $input): ?User {
        $activeSuperAdminExists = DB::table('users')
            ->where('role', StaffRole::SuperAdmin->value)
            ->where('is_active', true)
            ->whereNull('deleted_at')
            ->lockForUpdate()
            ->exists();

        if ($activeSuperAdminExists) {
            return null;
        }

        $user = User::query()->create([
            'name' => $input['name'],
            'email' => $input['email'],
            'phone' => $input['phone'],
            'password' => $input['password'],
            'is_active' => true,
        ]);
        if ($user->email !== null) {
            $user->markEmailAsVerified();
        }
        $user->role = StaffRole::SuperAdmin;
        $user->save();

        $auditLogger->log('admin.created', $user, null, [
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'role' => $user->role->value,
            'permissions' => [],
            'is_active' => $user->is_active,
        ]);

        return $user;
    });

    if ($user === null) {
        $this->error('An active super admin already exists; bootstrap is only available before the first one.');

        return Command::FAILURE;
    }

    $this->info("Created initial super admin account {$user->getKey()}.");

    return Command::SUCCESS;
})->purpose('Create the first active super admin account during initial setup');
