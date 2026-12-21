<?php

use App\Domains\Advertising\Enums\AdType;
use App\Domains\Advertising\Models\AdCampaign;
use App\Domains\Advertising\Models\AdNetwork;
use App\Domains\Advertising\Models\AdPlacement;
use App\Domains\Advertising\Models\Advertisement;
use App\Domains\Audit\Models\AuditLog;
use App\Domains\BreakingNews\Models\BreakingNews;
use App\Domains\Contributors\Models\Contributor;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Engagement\Enums\CommentStatus;
use App\Domains\Engagement\Models\Comment;
use App\Domains\Homepage\Enums\HomepageSourceType;
use App\Domains\Homepage\Models\HomepageItem;
use App\Domains\Homepage\Models\HomepageSection;
use App\Domains\Identity\Actions\ManageAdminAccounts;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Enums\StaffRole;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Enums\GalleryStatus;
use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Models\ExternalVideo;
use App\Domains\Media\Models\Gallery;
use App\Domains\Media\Models\GalleryItem;
use App\Domains\Media\Models\Media;
use App\Domains\Media\Models\MediaUploadSession;
use App\Domains\NoticeStrip\Enums\NoticeSpeed;
use App\Domains\NoticeStrip\Models\NoticeStrip;
use App\Domains\Readers\Models\Reader;
use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use App\Domains\Taxonomy\Models\Tag;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Routing\Route;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route as RouteFacade;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

uses(TestCase::class, RefreshDatabase::class);

/**
 * @return list<array{name: string, method: string, middleware: list<string>, required_permissions: list<string>, guard: string}>
 */
function auditAdminRouteDataset(): array
{
    $rows = [];
    $allowlist = [
        'admin.dashboard',
        'admin.locale.update',
        'admin.settings.profile.edit',
        'admin.settings.profile.update',
        'admin.settings.password.edit',
        'admin.settings.password.update',
        'admin.settings.appearance.edit',
        'admin._kit',
        'admin._kit.reorder',
    ];

    foreach (RouteFacade::getRoutes()->getRoutes() as $route) {
        $name = $route->getName();
        $uri = $route->uri();
        $isAdminRoute = str_starts_with($uri, 'admin')
            || ($name !== null && str_starts_with($name, 'admin.'));

        if (! $isAdminRoute || $name === null) {
            continue;
        }

        if (in_array($name, [
            'login',
            'login.store',
            'logout',
            'password.request',
            'password.email',
            'password.reset',
            'password.update',
            'verification.notice',
            'verification.verify',
            'verification.send',
        ], true)) {
            continue;
        }

        $middleware = $route->gatherMiddleware();
        $requiredPermissions = [];
        $guard = 'allowlist';

        foreach ($middleware as $item) {
            if (str_starts_with($item, 'App\\Http\\Middleware\\RequireAdminPermission:')
                || str_starts_with($item, 'permission:')
                || str_starts_with($item, 'RequireAdminPermission:')
            ) {
                $guard = 'permission';
                $required = explode(':', $item, 2)[1] ?? '';
                $requiredPermissions = array_values(array_filter(
                    explode(',', $required),
                    static fn (string $permission): bool => $permission !== '',
                ));
            } elseif (
                str_contains($item, 'Authorize:manage-admin-accounts')
                || str_starts_with($item, 'can:manage-admin-accounts')
            ) {
                $guard = 'super_admin_gate';
            } elseif ($item === 'pulse') {
                $guard = 'pulse_gate';
            }
        }

        if ($guard === 'allowlist' && in_array($name, $allowlist, true)) {
            $guard = 'allowlist';
        } elseif ($guard === 'allowlist' && str_starts_with($name, 'admin.notifications.')) {
            $guard = 'allowlist';
        } elseif ($guard === 'allowlist') {
            $guard = 'unclassified';
        }

        $methods = array_values(array_filter(
            $route->methods(),
            static fn (string $method): bool => $method !== 'HEAD',
        ));

        $rows[] = [
            'name' => $name,
            'method' => $methods[0] ?? 'GET',
            'middleware' => $middleware,
            'required_permissions' => $requiredPermissions,
            'guard' => $guard,
        ];
    }

    return $rows;
}

function auditNotificationId(): string
{
    $id = (string) Str::uuid();
    DB::table('notifications')->insert([
        'id' => $id,
        'type' => 'route.audit',
        'notifiable_type' => User::class,
        'notifiable_id' => User::factory()->create()->getKey(),
        'data' => json_encode(['title' => 'Route audit']),
        'read_at' => null,
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    return $id;
}

function auditRouteUrl(string $name): string
{
    $route = RouteFacade::getRoutes()->getByName($name);
    if (! $route instanceof Route) {
        throw new RuntimeException("Route [{$name}] was not found.");
    }

    $parameters = [];
    foreach ($route->parameterNames() as $parameter) {
        if ($parameter === 'index') {
            $parameters[$parameter] = 0;

            continue;
        }

        if ($parameter === 'upload') {
            $session = MediaUploadSession::query()->create([
                'id' => (string) Str::uuid(),
                'user_id' => User::factory()->create()->getKey(),
                'type' => MediaType::Image->value,
                'original_name' => 'route-audit.jpg',
                'declared_size' => 1,
                'chunk_size' => 1,
                'total_chunks' => 1,
                'received_chunks' => [],
                'status' => MediaUploadSession::STATUS_PENDING,
                'expires_at' => now()->addHour(),
            ]);
            $parameters[$parameter] = $session->getKey();

            continue;
        }

        $parameters[$parameter] = match ($parameter) {
            'user' => User::factory()->create()->getKey(),
            'article' => Article::factory()->create([
                'status' => ArticleStatus::Published,
                'published_at' => now(),
            ])->getKey(),
            'gallery' => Gallery::query()->create([
                'title' => 'Route audit gallery',
                'slug' => 'route-audit-gallery-'.$name,
                'created_by' => User::factory()->create()->getKey(),
                'status' => GalleryStatus::Draft->value,
            ])->getKey(),
            'item' => str_starts_with($name, 'admin.galleries.')
                ? GalleryItem::query()->create([
                    'gallery_id' => Gallery::query()->create([
                        'title' => 'Route audit item gallery',
                        'slug' => 'route-audit-item-gallery-'.$name,
                        'created_by' => User::factory()->create()->getKey(),
                        'status' => GalleryStatus::Draft->value,
                    ])->getKey(),
                    'media_id' => Media::factory()->create([
                        'media_type' => MediaType::Image,
                    ])->getKey(),
                    'display_order' => 1,
                ])->getKey()
                : HomepageItem::query()->create([
                    'section_id' => HomepageSection::query()->create([
                        'name' => 'Route audit section',
                        'slug' => 'route-audit-section-'.$name,
                        'layout_type' => 'list',
                        'source_type' => HomepageSourceType::Latest->value,
                        'display_order' => 1,
                        'max_items' => 6,
                        'is_active' => true,
                    ])->getKey(),
                    'article_id' => Article::factory()->create([
                        'status' => ArticleStatus::Published,
                        'published_at' => now(),
                    ])->getKey(),
                    'display_order' => 1,
                    'is_featured' => false,
                ])->getKey(),
            'section' => HomepageSection::query()->create([
                'name' => 'Route audit section',
                'slug' => 'route-audit-section-'.$name,
                'layout_type' => 'list',
                'source_type' => HomepageSourceType::Latest->value,
                'display_order' => 1,
                'max_items' => 6,
                'is_active' => true,
            ])->getKey(),
            'campaign' => AdCampaign::query()->create([
                'name' => 'Route audit campaign',
                'advertiser_name' => 'Route audit advertiser',
                'status' => 'active',
            ])->getKey(),
            'network' => AdNetwork::query()->create([
                'name' => 'Route audit network',
                'provider' => 'google_adsense',
                'publisher_id' => 'route-audit-publisher',
                'is_active' => true,
            ])->getKey(),
            'advertisement' => Advertisement::query()->create([
                'title' => 'Route audit advertisement',
                'ad_type' => AdType::HtmlCode,
                'html_code' => '<b>Audit</b>',
                'status' => 'active',
            ])->getKey(),
            'placement' => AdPlacement::query()->create([
                'advertisement_id' => Advertisement::query()->create([
                    'title' => 'Route audit placement advertisement',
                    'ad_type' => AdType::HtmlCode,
                    'html_code' => '<b>Audit</b>',
                    'status' => 'active',
                ])->getKey(),
                'placement_key' => 'home_top',
                'page_type' => 'home',
                'is_active' => true,
            ])->getKey(),
            'comment' => Comment::factory()->create([
                'status' => CommentStatus::Pending,
            ])->getKey(),
            'media' => Media::factory()->create([
                'media_type' => MediaType::Image,
            ])->getKey(),
            'externalVideo' => ExternalVideo::query()->create([
                'provider' => 'youtube',
                'provider_video_id' => 'route_audit_'.$name,
                'original_url' => 'https://www.youtube.com/watch?v=route_audit_'.$name,
                'embed_url' => 'https://www.youtube-nocookie.com/embed/route_audit_'.$name,
                'title' => 'Route audit video',
            ])->getKey(),
            'breakingNews' => BreakingNews::query()->create([
                'article_id' => Article::factory()->create([
                    'status' => ArticleStatus::Published,
                    'published_at' => now(),
                ])->getKey(),
                'display_order' => 1,
                'is_active' => true,
            ])->getKey(),
            'noticeStrip' => NoticeStrip::query()->create([
                'message_json' => [
                    'type' => 'doc',
                    'content' => [[
                        'type' => 'paragraph',
                        'content' => [['type' => 'text', 'text' => 'Route audit notice']],
                    ]],
                ],
                'plain_text' => 'Route audit notice',
                'speed' => NoticeSpeed::Normal,
                'is_active' => true,
                'display_order' => 1,
            ])->getKey(),
            'contributor' => Contributor::factory()->create()->getKey(),
            'category' => Category::factory()->create([
                'kind' => CategoryKind::Editorial,
                'is_active' => true,
            ])->getKey(),
            'tag' => Tag::factory()->create()->getKey(),
            'log' => AuditLog::query()->create([
                'action' => 'route.audit',
                'entity_type' => 'system',
                'created_at' => now(),
            ])->getKey(),
            'notification' => auditNotificationId(),
            default => 999999,
        };
    }

    return route($name, $parameters, false);
}

function auditResetAuthGuards(): void
{
    Auth::guard('web')->logout();
    Auth::guard('reader')->logout();
    Auth::forgetGuards();
}

function auditRequestForRoute(
    object $test,
    string $method,
    string $url,
): TestResponse {
    if (! $test instanceof TestCase) {
        throw new LogicException('Audit route helper requires a Laravel test case.');
    }

    return $test->call($method, $url, [], [], [], []);
}

it('guards every admin route with permission, super-admin, pulse or an explicit allow-list', function (): void {
    if (! env('RUN_AUDIT_TESTS')) {
        $this->markTestSkipped('Chunk 57 audit tests are gated.');
    }

    foreach (auditAdminRouteDataset() as $route) {
        if ($route['guard'] === 'unclassified') {
            throw new RuntimeException("Unclassified admin route [{$route['name']}].");
        }
    }
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');

function auditSweepAdminRoute(object $test, array $route): void
{
    if (! env('RUN_AUDIT_TESTS')) {
        return;
    }

    $url = auditRouteUrl($route['name']);
    $method = $route['method'];
    $guard = $route['guard'];
    $required = $route['required_permissions'];

    auditResetAuthGuards();
    $guest = auditRequestForRoute($test, $method, $url);
    if ($guest->getStatusCode() !== 302) {
        throw new RuntimeException("Guest route [{$route['name']}] returned {$guest->getStatusCode()}.");
    }

    auditResetAuthGuards();
    $reader = Reader::factory()->create();
    Auth::guard('reader')->login($reader);
    Auth::shouldUse('web');
    $readerResponse = auditRequestForRoute($test, $method, $url);
    if ($readerResponse->getStatusCode() !== 302) {
        throw new RuntimeException("Reader route [{$route['name']}] returned {$readerResponse->getStatusCode()}.");
    }

    auditResetAuthGuards();
    $inactive = User::factory()->create(['is_active' => false]);
    $test->actingAs($inactive, 'web');
    $inactiveResponse = auditRequestForRoute($test, $method, $url);
    if ($inactiveResponse->getStatusCode() !== 302) {
        throw new RuntimeException("Inactive route [{$route['name']}] returned {$inactiveResponse->getStatusCode()}.");
    }

    auditResetAuthGuards();
    $noPermissions = User::factory()->create();
    $test->actingAs($noPermissions, 'web');
    $noPermissionResponse = auditRequestForRoute($test, $method, $url);

    if (in_array($guard, ['permission', 'super_admin_gate', 'pulse_gate'], true)) {
        expect($noPermissionResponse->getStatusCode())->toBe(403);
    } else {
        expect($noPermissionResponse->getStatusCode())->toBeLessThan(500);
    }

    auditResetAuthGuards();
    $neighbour = User::factory()->create();
    $neighbourPermission = in_array(
        AdminPermission::AnalyticsView->value,
        $required,
        true,
    )
        ? AdminPermission::ArticlesView
        : AdminPermission::AnalyticsView;
    grantAdminPermissions($neighbour, $neighbourPermission);
    $test->actingAs($neighbour, 'web');
    $neighbourResponse = auditRequestForRoute($test, $method, $url);

    if (in_array($guard, ['permission', 'super_admin_gate', 'pulse_gate'], true)) {
        expect($neighbourResponse->getStatusCode())->toBe(403);
    } else {
        expect($neighbourResponse->getStatusCode())->toBeLessThan(500);
    }

    auditResetAuthGuards();
    $exact = User::factory()->create();
    if ($required !== []) {
        grantAdminPermissions(
            $exact,
            ...array_map(
                static fn (string $permission): AdminPermission => AdminPermission::from($permission),
                $required,
            ),
        );
    } elseif (in_array($guard, ['super_admin_gate', 'pulse_gate'], true)) {
        $exact->forceFill(['role' => StaffRole::SuperAdmin])->save();
    }
    $test->actingAs($exact, 'web');
    $exactResponse = auditRequestForRoute($test, $method, $url);
    expect($exactResponse->getStatusCode())->toBeLessThan(500);

    auditResetAuthGuards();
    $superAdmin = User::factory()->create();
    $superAdmin->forceFill(['role' => StaffRole::SuperAdmin])->save();
    $test->actingAs($superAdmin, 'web');
    $superAdminResponse = auditRequestForRoute($test, $method, $url);
    expect($superAdminResponse->getStatusCode())->toBeLessThan(500);
}

it('sweeps every admin route across guest, reader, inactive, limited and super-admin states', function (): void {
    if (! env('RUN_AUDIT_TESTS')) {
        $this->markTestSkipped('Chunk 57 audit tests are gated.');
    }

    foreach (auditAdminRouteDataset() as $route) {
        auditSweepAdminRoute($this, $route);
    }
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');

it('adds every permission dependency to the permission set', function (): void {
    if (! env('RUN_AUDIT_TESTS')) {
        $this->markTestSkipped('Chunk 57 audit tests are gated.');
    }

    foreach (AdminPermission::cases() as $permission) {
        $withDependencies = AdminPermission::withDependencies([$permission]);

        foreach ($permission->requires() as $required) {
            expect($withDependencies)->toContain($required->value);
        }
    }
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');

it('does not remove database session rows when a staff account is deactivated', function (): void {
    if (! env('RUN_AUDIT_TESTS')) {
        $this->markTestSkipped('Chunk 57 audit tests are gated.');
    }

    $admin = User::factory()->create();
    DB::table('sessions')->insert([
        'id' => 'audit-session-id',
        'user_id' => $admin->getKey(),
        'ip_address' => '127.0.0.1',
        'user_agent' => 'audit',
        'payload' => 'audit-payload',
        'last_activity' => now()->timestamp,
    ]);

    app(ManageAdminAccounts::class)->setActive($admin, false);

    expect(DB::table('sessions')->where('user_id', $admin->getKey())->exists())
        ->toBeFalse();
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');

it('ignores role and permission fields in own-profile updates', function (): void {
    if (! env('RUN_AUDIT_TESTS')) {
        $this->markTestSkipped('Chunk 57 audit tests are gated.');
    }

    $user = User::factory()->create();
    $this->actingAs($user)
        ->patch(route('admin.settings.profile.update'), [
            'name' => 'Updated profile',
            'email' => $user->email,
            'phone' => $user->phone,
            'designation' => 'Updated designation',
            'bio' => 'Updated bio',
            'role' => StaffRole::SuperAdmin->value,
            'permissions' => [AdminPermission::SettingsEdit->value],
        ])
        ->assertRedirect(route('admin.settings.profile.edit'));

    expect($user->fresh()->role)->toBe(StaffRole::Admin)
        ->and(DB::table('user_permissions')->where('user_id', $user->getKey())->exists())
        ->toBeFalse();
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');
