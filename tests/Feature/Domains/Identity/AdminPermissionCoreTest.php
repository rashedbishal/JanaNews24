<?php

use App\Domains\Audit\Models\AuditLog;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Enums\StaffRole;
use App\Domains\Identity\Models\User;
use Illuminate\Support\Facades\DB;

it('defines exactly the delegated permission catalogue with the expected group and sensitivity', function (): void {
    expect(array_column(AdminPermission::cases(), 'value'))->toBe([
        'articles.view',
        'articles.create',
        'articles.edit',
        'articles.archive',
        'articles.correct',
        'articles.delete',
        'categories.view',
        'categories.create',
        'categories.edit',
        'categories.delete',
        'categories.reorder',
        'tags.view',
        'tags.create',
        'tags.edit',
        'tags.delete',
        'contributors.view',
        'contributors.create',
        'contributors.edit',
        'contributors.delete',
        'media.view',
        'media.upload',
        'media.edit',
        'media.delete',
        'galleries.view',
        'galleries.create',
        'galleries.edit',
        'galleries.delete',
        'galleries.publish',
        'galleries.archive',
        'galleries.items.add',
        'galleries.items.edit',
        'galleries.items.remove',
        'galleries.items.reorder',
        'videos.view',
        'videos.create',
        'videos.edit',
        'videos.delete',
        'homepage.view',
        'homepage.sections.create',
        'homepage.sections.edit',
        'homepage.sections.delete',
        'homepage.sections.reorder',
        'homepage.items.add',
        'homepage.items.edit',
        'homepage.items.remove',
        'homepage.items.reorder',
        'breaking_news.view',
        'breaking_news.create',
        'breaking_news.edit',
        'breaking_news.delete',
        'breaking_news.reorder',
        'notice_strips.view',
        'notice_strips.create',
        'notice_strips.edit',
        'notice_strips.delete',
        'notice_strips.toggle',
        'notice_strips.reorder',
        'comments.view',
        'comments.moderate',
        'advertising.view',
        'advertising.create',
        'advertising.edit',
        'advertising.delete',
        'newsletter.view',
        'newsletter.export',
        'analytics.view',
        'audit_logs.view',
        'settings.view',
        'settings.edit',
    ]);

    expect(AdminPermission::CategoriesCreate->module())->toBe('taxonomy')
        ->and(AdminPermission::TagsEdit->module())->toBe('taxonomy')
        ->and(AdminPermission::GalleriesView->module())->toBe('galleries')
        ->and(AdminPermission::SettingsEdit->translationKey())->toBe('permissions.settings.edit')
        ->and(AdminPermission::SettingsEdit->isSensitive())->toBeTrue()
        ->and(AdminPermission::ArticlesDelete->module())->toBe('articles')
        ->and(AdminPermission::ArticlesDelete->isSensitive())->toBeTrue()
        ->and(AdminPermission::ArticlesDelete->requires())->toBe([AdminPermission::ArticlesView])
        ->and(AdminPermission::ArticlesView->isSensitive())->toBeFalse()
        ->and(array_column(StaffRole::cases(), 'value'))->toBe(['super_admin', 'admin']);
});

it('defaults new staff to admin and does not mass assign their role', function (): void {
    $user = User::query()->create([
        'name' => 'Default Admin',
        'email' => 'default-admin@example.test',
        'password' => 'password',
        'role' => StaffRole::SuperAdmin->value,
    ]);

    expect($user->fresh()->role)->toBe(StaffRole::Admin)
        ->and($user->isFillable('role'))->toBeFalse();
});

it('grants permissions only to admins with explicit user permission rows', function (): void {
    $admin = User::factory()->create();

    expect($admin->role)->toBe(StaffRole::Admin)
        ->and($admin->hasPermission(AdminPermission::ArticlesView))->toBeFalse()
        ->and($admin->hasPermission('not.a.permission'))->toBeFalse();

    DB::table('user_permissions')->insert([
        'user_id' => $admin->getKey(),
        'permission' => AdminPermission::ArticlesView->value,
        'created_at' => now(),
    ]);

    expect($admin->hasPermission(AdminPermission::ArticlesView))->toBeFalse()
        ->and(User::query()->findOrFail($admin->getKey())->hasPermission('articles.view'))->toBeTrue();
});

it('rejects historical permission rows that lack transitive prerequisites', function (): void {
    $admin = User::factory()->create();
    DB::table('user_permissions')->insert([
        'user_id' => $admin->getKey(),
        'permission' => AdminPermission::ArticlesCreate->value,
        'created_at' => now(),
    ]);

    expect($admin->hasPermission(AdminPermission::ArticlesCreate))->toBeFalse()
        ->and(AdminPermission::withDependencies([AdminPermission::ArticlesCreate]))
        ->toBe([AdminPermission::ArticlesCreate->value, AdminPermission::ArticlesView->value]);
});

it('allows an active super admin every known permission without permission rows', function (): void {
    $superAdmin = User::factory()->create();
    $superAdmin->role = StaffRole::SuperAdmin;
    $superAdmin->save();

    foreach (AdminPermission::cases() as $permission) {
        expect($superAdmin->hasPermission($permission))->toBeTrue();
    }

    expect($superAdmin->hasPermission('unknown.permission'))->toBeFalse();
});

it('denies permissions to inactive and soft-deleted super admins', function (): void {
    $superAdmin = User::factory()->create();
    $superAdmin->role = StaffRole::SuperAdmin;
    $superAdmin->save();

    $superAdmin->is_active = false;
    expect($superAdmin->hasPermission(AdminPermission::SettingsEdit))->toBeFalse();

    $superAdmin->is_active = true;
    $superAdmin->delete();

    expect($superAdmin->hasPermission(AdminPermission::SettingsEdit))->toBeFalse();
});

it('bootstraps the first super admin once and audits the creation', function (): void {
    $password = 'SecureBootstrap123!';

    $this->artisan('admin:bootstrap-super-admin')
        ->expectsQuestion('Name', 'Initial Super Admin')
        ->expectsQuestion('Email (optional)', 'root@example.test')
        ->expectsQuestion('Phone (optional)', '')
        ->expectsQuestion('Password (minimum 12 characters)', $password)
        ->expectsQuestion('Confirm password', $password)
        ->expectsOutputToContain('Created initial super admin account')
        ->assertExitCode(0);

    $superAdmin = User::query()->where('email', 'root@example.test')->firstOrFail();

    expect($superAdmin->role)->toBe(StaffRole::SuperAdmin)
        ->and($superAdmin->is_active)->toBeTrue()
        ->and($superAdmin->email_verified_at)->not->toBeNull()
        ->and(AuditLog::query()
            ->where('action', 'admin.created')
            ->where('entity_id', $superAdmin->getKey())
            ->exists())
        ->toBeTrue();
});

it('refuses to bootstrap when an active super admin already exists', function (): void {
    $superAdmin = User::factory()->create();
    $superAdmin->role = StaffRole::SuperAdmin;
    $superAdmin->save();

    $this->artisan('admin:bootstrap-super-admin')
        ->expectsQuestion('Name', 'Another Super Admin')
        ->expectsQuestion('Email (optional)', 'another-root@example.test')
        ->expectsQuestion('Phone (optional)', '')
        ->expectsQuestion('Password (minimum 12 characters)', 'SecureBootstrap123!')
        ->expectsQuestion('Confirm password', 'SecureBootstrap123!')
        ->expectsOutputToContain('An active super admin already exists')
        ->assertExitCode(1);

    expect(User::query()->where('role', StaffRole::SuperAdmin->value)->count())->toBe(1);
});
