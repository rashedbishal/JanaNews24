<?php

use App\Domains\Analytics\Actions\AggregateArticleViews;
use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Editorial\Actions\PublishDueArticles;
use App\Domains\Identity\Enums\StaffRole;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Actions\ConvertLegacyMediaToWebp;
use App\Domains\Media\Actions\PruneMediaUploadSessions;
use App\Domains\Notifications\Actions\NotifyCommentModerators;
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
