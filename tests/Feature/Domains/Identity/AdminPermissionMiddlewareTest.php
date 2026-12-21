<?php

use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Enums\StaffRole;
use App\Domains\Identity\Models\User;
use Illuminate\Support\Facades\DB;

it('renders a translated Inertia 403 page for an unauthorized admin screen', function (): void {
    $admin = User::factory()->create();

    $response = $this->actingAs($admin)
        ->get(route('admin.analytics.index'))
        ->assertForbidden();

    if (! preg_match('/<script data-page="app" type="application\\/json">(.*?)<\\/script>/s', $response->getContent(), $matches)) {
        throw new RuntimeException('Inertia page data was not present in the forbidden response.');
    }

    $page = json_decode($matches[1], true, 512, JSON_THROW_ON_ERROR);

    expect(data_get($page, 'component'))->toBe('admin/errors/forbidden')
        ->and(data_get($page, 'props.message'))->toBe(__('admin.forbidden'));
});

it('returns a JSON 403 for an unauthorized lookup endpoint', function (): void {
    $admin = User::factory()->create();

    $this->actingAs($admin)
        ->getJson(route('admin.tags.search'))
        ->assertForbidden()
        ->assertExactJson(['message' => __('admin.forbidden')]);
});

it('accepts any permission that grants access to a shared lookup endpoint', function (): void {
    $admin = User::factory()->create();
    DB::table('user_permissions')->insert([
        ['user_id' => $admin->getKey(), 'permission' => AdminPermission::ArticlesView->value, 'created_at' => now()],
        ['user_id' => $admin->getKey(), 'permission' => AdminPermission::ArticlesCreate->value, 'created_at' => now()],
    ]);

    $this->actingAs($admin)
        ->getJson(route('admin.tags.search', ['q' => 'test']))
        ->assertOk()
        ->assertExactJson([]);
});

it('allows super admins all protected screens without grant rows', function (): void {
    $superAdmin = User::factory()->create();
    $superAdmin->role = StaffRole::SuperAdmin;
    $superAdmin->save();

    $this->actingAs($superAdmin)
        ->get(route('admin.analytics.index'))
        ->assertOk();
});

it('keeps the dashboard and own account pages available without module grants', function (): void {
    $admin = User::factory()->create();

    $this->actingAs($admin)->get(route('admin.dashboard'))->assertOk();
    $this->actingAs($admin)->get(route('admin.settings.profile.edit'))->assertOk();
    $this->actingAs($admin)->get(route('admin.settings.password.edit'))->assertOk();
});

it('shares role and resolved permissions only for admin-area pages', function (): void {
    $admin = User::factory()->create();

    $this->actingAs($admin)
        ->get(route('admin.dashboard'))
        ->assertInertia(fn ($page) => $page->where('auth.role', StaffRole::Admin->value)
            ->where('auth.permissions', []));

    $superAdmin = User::factory()->create();
    $superAdmin->role = StaffRole::SuperAdmin;
    $superAdmin->save();

    $this->actingAs($superAdmin)
        ->get(route('admin.dashboard'))
        ->assertInertia(fn ($page) => $page->where(
            'auth.permissions',
            array_column(AdminPermission::cases(), 'value'),
        ));

    $this->get(route('public.home'))
        ->assertInertia(fn ($page) => $page
            ->missing('auth.role')
            ->missing('auth.permissions'));
});
