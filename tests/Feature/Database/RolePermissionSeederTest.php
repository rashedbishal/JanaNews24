<?php

use App\Domains\Homepage\Models\HomepageSection;
use App\Domains\Identity\Models\Permission;
use App\Domains\Identity\Models\Role;
use App\Domains\Identity\Models\User;
use App\Domains\Identity\Services\PermissionResolver;
use App\Domains\Taxonomy\Models\Category;
use Database\Seeders\CategorySeeder;
use Database\Seeders\HomepageSectionSeeder;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\SiteSettingSeeder;
use Illuminate\Support\Facades\DB;

it('seeds the exact permissions and permission matrix for each system role', function (): void {
    $this->seed([
        PermissionSeeder::class,
        RoleSeeder::class,
        RolePermissionSeeder::class,
    ]);

    $articleEditorPermissions = [
        'articles.create',
        'articles.edit_own',
        'articles.edit_any',
        'articles.submit',
        'articles.claim',
        'articles.review',
        'articles.approve',
        'articles.publish',
        'articles.edit_published',
        'articles.classify_override',
        'articles.reassign',
        'articles.archive',
        'articles.correct',
    ];

    $expectedPermissions = [
        'super_admin' => Permission::NAMES,
        'admin' => [
            'users.manage',
            'settings.manage',
            'audit_logs.view',
            'analytics.view',
        ],
        'editor_in_chief' => [
            ...$articleEditorPermissions,
            'media.upload',
            'media.delete',
            'categories.manage',
            'tags.manage',
            'contributors.manage',
            'homepage.manage',
            'breaking_news.manage',
            'comments.moderate',
            'analytics.view',
            'audit_logs.view',
        ],
        'managing_editor' => [
            ...$articleEditorPermissions,
            'media.upload',
            'media.delete',
            'categories.manage',
            'tags.manage',
            'contributors.manage',
            'homepage.manage',
            'breaking_news.manage',
            'comments.moderate',
            'analytics.view',
            'audit_logs.view',
        ],
        'news_editor' => [
            'articles.create',
            'articles.edit_own',
            'articles.edit_any',
            'articles.submit',
            'articles.claim',
            'articles.review',
            'articles.approve',
            'articles.publish',
            'articles.edit_published',
            'articles.archive',
            'articles.correct',
            'media.upload',
            'tags.manage',
            'homepage.manage',
            'breaking_news.manage',
            'comments.moderate',
            'analytics.view',
        ],
        'sub_editor' => [
            'articles.create',
            'articles.edit_own',
            'articles.edit_any',
            'articles.submit',
            'articles.claim',
            'articles.review',
            'media.upload',
            'tags.manage',
            'comments.moderate',
        ],
        'reporter' => [
            'articles.create',
            'articles.edit_own',
            'articles.submit',
            'media.upload',
            'media.manage_own',
        ],
        'photographer' => [
            'media.upload',
            'media.manage_own',
            'galleries.manage',
        ],
        'video_editor' => [
            'media.upload',
            'media.manage_own',
            'videos.manage',
        ],
        'ad_manager' => [
            'advertisements.manage',
            'analytics.view',
        ],
    ];

    expect(Permission::query()->count())->toBe(31);
    expect(Role::query()->count())->toBe(10);

    foreach ($expectedPermissions as $roleName => $permissionNames) {
        sort($permissionNames);

        $actualPermissions = Role::query()
            ->where('name', $roleName)
            ->firstOrFail()
            ->permissions()
            ->orderBy('permissions.name')
            ->pluck('permissions.name')
            ->all();

        expect($actualPermissions)->toBe($permissionNames);
    }

    $this->seed(RolePermissionSeeder::class);
    expect(Role::query()->where('name', 'editor_in_chief')->firstOrFail()->permissions()->count())->toBe(23)
        ->and(Role::query()->where('name', 'super_admin')->firstOrFail()->permissions()->where('name', 'notice_strips.manage')->exists())->toBeTrue()
        ->and(Role::query()->where('name', 'editor_in_chief')->firstOrFail()->permissions()->where('name', 'notice_strips.manage')->exists())->toBeFalse();
});

it('refreshes cached super admin permissions when seeding grants all permissions', function (): void {
    $this->seed([
        PermissionSeeder::class,
        RoleSeeder::class,
    ]);

    $role = Role::query()->where('name', 'super_admin')->firstOrFail();
    $user = User::factory()->create();
    $user->roles()->attach($role, ['assigned_at' => now()]);

    expect(app(PermissionResolver::class)->permissionsFor($user))->toBe([]);

    $this->seed(RolePermissionSeeder::class);

    expect($user->fresh()->hasPermission('articles.publish'))->toBeTrue()
        ->and($user->fresh()->hasPermission('roles.manage'))->toBeTrue()
        ->and(app(PermissionResolver::class)->permissionsFor($user))
        ->toBe(Permission::query()->orderBy('name')->pluck('name')->all());
});

it('seeds categories, homepage sections and site settings idempotently', function (): void {
    $seeders = [
        CategorySeeder::class,
        HomepageSectionSeeder::class,
        SiteSettingSeeder::class,
    ];

    $this->seed($seeders);
    $this->seed($seeders);

    expect(Category::query()->count())->toBe(18)
        ->and(HomepageSection::query()->count())->toBe(10)
        ->and(DB::table('site_settings')->count())->toBe(20)
        ->and(HomepageSection::query()->where('source_type', 'category')->count())->toBe(7)
        ->and(HomepageSection::query()->whereNull('source_category_id')->count())->toBe(3);
});
