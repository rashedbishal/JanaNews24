<?php

use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Enums\StaffRole;
use App\Domains\Identity\Models\User;
use App\Http\Middleware\HandleInertiaRequests;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * @return array<string, mixed>
 */
function inertiaDashboardAfterLogin(object $test, User $user): array
{
    if (! $test instanceof TestCase) {
        throw new LogicException('The Inertia login helper requires a Laravel test case.');
    }

    $version = app(HandleInertiaRequests::class)->version(Request::create('/admin/login'));
    $headers = [
        'X-Inertia' => 'true',
        'X-Inertia-Version' => $version ?? '',
    ];

    $response = $test->withHeaders($headers)
        ->followingRedirects()
        ->post(route('login.store'), [
            'login' => $user->email,
            'password' => 'password',
        ]);

    $response->assertOk()->assertHeader('X-Inertia', 'true');

    $page = json_decode($response->getContent(), true, flags: JSON_THROW_ON_ERROR);

    $test->flushHeaders();
    $fullPageResponse = $test->get(route('admin.dashboard'));
    $fullPageResponse->assertOk();
    $fullPage = $fullPageResponse->viewData('page');

    expect($fullPage)->toBeArray()
        ->and($page['component'])->toBe($fullPage['component'])
        ->and($page['url'])->toBe($fullPage['url'])
        ->and($page['version'])->toBe($fullPage['version'])
        ->and(array_keys($page['props']))->toEqualCanonicalizing(array_keys($fullPage['props']))
        ->and($page['props']['auth'])->toBe($fullPage['props']['auth'])
        ->and($page['props']['flash'])->toBe($fullPage['props']['flash'])
        ->and($page['props']['adminLocale'])->toBe($fullPage['props']['adminLocale'])
        ->and($page['props']['notificationFeed'])->toBe($fullPage['props']['notificationFeed']);

    return $page;
}

it('shares the super admin identity and grants on the first Inertia dashboard visit after login', function (): void {
    $user = User::factory()->create();
    $user->forceFill(['role' => StaffRole::SuperAdmin])->save();

    $page = inertiaDashboardAfterLogin($this, $user);

    expect($page['component'])->toBe('admin/dashboard')
        ->and($page['props']['auth']['user']['id'])->toBe($user->getKey())
        ->and($page['props']['auth']['role'])->toBe(StaffRole::SuperAdmin->value)
        ->and($page['props']['auth']['permissions'])->toBe(
            array_map(
                static fn (AdminPermission $permission): string => $permission->value,
                AdminPermission::cases(),
            ),
        )
        ->and($page['props'])->not->toHaveKey('navigation')
        ->and($page['props'])->not->toHaveKey('publicSite')
        ->and($page['props'])->not->toHaveKey('breakingNews');
});

it('shares limited admin permissions on the first Inertia dashboard visit after login', function (): void {
    $user = User::factory()->create(['ui_locale' => 'en']);
    DB::table('user_permissions')->insert([
        'user_id' => $user->getKey(),
        'permission' => AdminPermission::ArticlesView->value,
        'created_at' => now(),
    ]);

    $page = inertiaDashboardAfterLogin($this, $user);

    expect($page['component'])->toBe('admin/dashboard')
        ->and($page['props']['auth']['user']['id'])->toBe($user->getKey())
        ->and($page['props']['auth']['role'])->toBe(StaffRole::Admin->value)
        ->and($page['props']['auth']['permissions'])->toBe([AdminPermission::ArticlesView->value])
        ->and($page['props']['adminLocale'])->toBe('en');
});

it('refreshes shared role and permission props after grants change and the staff member logs in again', function (): void {
    $user = User::factory()->create();
    DB::table('user_permissions')->insert([
        'user_id' => $user->getKey(),
        'permission' => AdminPermission::ArticlesView->value,
        'created_at' => now(),
    ]);

    $firstPage = inertiaDashboardAfterLogin($this, $user);
    expect($firstPage['props']['auth']['permissions'])->toBe([AdminPermission::ArticlesView->value]);

    $this->post(route('logout'))->assertRedirect(route('public.home'));
    DB::table('user_permissions')->where('user_id', $user->getKey())->delete();
    DB::table('user_permissions')->insert([
        'user_id' => $user->getKey(),
        'permission' => AdminPermission::AnalyticsView->value,
        'created_at' => now(),
    ]);

    $secondPage = inertiaDashboardAfterLogin($this, $user);
    expect($secondPage['props']['auth']['permissions'])->toBe([AdminPermission::AnalyticsView->value]);
});

it('renders an empty dashboard payload for an admin with no permissions', function (): void {
    $user = User::factory()->create();

    $page = inertiaDashboardAfterLogin($this, $user);

    expect($page['props']['widgets'])->toBe([])
        ->and($page['props']['auth']['permissions'])->toBe([]);
});

it('keeps auth props present on partial admin responses', function (): void {
    $user = User::factory()->create();
    $user->forceFill(['role' => StaffRole::SuperAdmin])->save();
    $this->actingAs($user);
    $version = app(HandleInertiaRequests::class)->version(Request::create('/admin'));

    $this->withHeaders([
        'X-Inertia' => 'true',
        'X-Inertia-Version' => $version ?? '',
        'X-Inertia-Partial-Component' => 'admin/dashboard',
        'X-Inertia-Partial-Data' => 'widgets',
    ])->get(route('admin.dashboard'))
        ->assertOk()
        ->assertHeader('X-Inertia', 'true')
        ->assertJsonPath('props.auth.user.id', $user->getKey())
        ->assertJsonPath('props.auth.role', StaffRole::SuperAdmin->value)
        ->assertJsonPath(
            'props.auth.permissions',
            array_map(
                static fn (AdminPermission $permission): string => $permission->value,
                AdminPermission::cases(),
            ),
        );
});

it('shares auth props on other admin screens as well', function (): void {
    $user = User::factory()->create();
    $user->forceFill(['role' => StaffRole::SuperAdmin])->save();
    $version = app(HandleInertiaRequests::class)->version(Request::create('/admin'));

    $this->actingAs($user)
        ->withHeaders([
            'X-Inertia' => 'true',
            'X-Inertia-Version' => $version ?? '',
        ])
        ->get(route('admin.articles.index'))
        ->assertOk()
        ->assertJsonPath('props.auth.user.id', $user->getKey())
        ->assertJsonPath('props.auth.role', StaffRole::SuperAdmin->value)
        ->assertJsonPath(
            'props.auth.permissions',
            array_map(
                static fn (AdminPermission $permission): string => $permission->value,
                AdminPermission::cases(),
            ),
        );
});
