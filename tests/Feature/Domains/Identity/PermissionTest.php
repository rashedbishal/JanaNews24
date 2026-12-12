<?php

use App\Domains\Identity\Models\Permission;
use App\Domains\Identity\Models\Role;
use App\Domains\Identity\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Support\Facades\Route;

beforeEach(function (): void {
    $this->seed([
        PermissionSeeder::class,
        RoleSeeder::class,
        RolePermissionSeeder::class,
    ]);
});

it('denies the category management gate to reporters and allows editor in chief', function (): void {
    Route::middleware(['web', 'auth', 'can:categories.manage'])
        ->get('/_test/categories', static fn () => response()->noContent());

    $reporter = User::factory()->create();
    $reporter->roles()->attach(Role::query()->where('name', 'reporter')->firstOrFail(), [
        'assigned_at' => now(),
    ]);

    $this->actingAs($reporter)
        ->get('/_test/categories')
        ->assertForbidden();

    $editor = User::factory()->create();
    $editor->roles()->attach(Role::query()->where('name', 'editor_in_chief')->firstOrFail(), [
        'assigned_at' => now(),
    ]);

    $this->actingAs($editor)
        ->get('/_test/categories')
        ->assertNoContent();
});

it('grants super admins every seeded permission', function (): void {
    $user = User::factory()->create();
    $role = Role::query()->where('name', 'super_admin')->firstOrFail();

    $user->roles()->attach($role, ['assigned_at' => now()]);

    expect($user->hasPermission('articles.approve'))->toBeTrue()
        ->and($user->can('articles.approve'))->toBeTrue()
        ->and($user->hasPermission('categories.manage'))->toBeTrue()
        ->and($user->hasPermission('videos.manage'))->toBeTrue()
        ->and($role->permissions()->orderBy('permissions.name')->pluck('permissions.name')->all())
        ->toBe(Permission::query()->orderBy('name')->pluck('name')->all());
});

it('invalidates cached permissions when role permissions or user roles change', function (): void {
    $user = User::factory()->create();
    $reporter = Role::query()->where('name', 'reporter')->firstOrFail();
    $editor = Role::query()->where('name', 'editor_in_chief')->firstOrFail();
    $user->roles()->attach($reporter, ['assigned_at' => now()]);

    expect($user->hasPermission('categories.manage'))->toBeFalse();

    $reporter->permissions()->attach(
        Permission::query()->where('name', 'categories.manage')->firstOrFail(),
    );

    expect($user->hasPermission('categories.manage'))->toBeTrue();

    $reporter->permissions()->detach(
        Permission::query()->where('name', 'categories.manage')->firstOrFail(),
    );

    expect($user->hasPermission('categories.manage'))->toBeFalse();

    $user->roles()->detach($reporter);
    expect($user->hasPermission('categories.manage'))->toBeFalse();

    $user->roles()->attach($editor, ['assigned_at' => now()]);
    expect($user->hasPermission('categories.manage'))->toBeTrue();
});

it('shares resolved permissions with Inertia for authenticated staff', function (): void {
    $user = User::factory()->create();
    $user->roles()->attach(
        Role::query()->where('name', 'reporter')->firstOrFail(),
        ['assigned_at' => now()],
    );

    $this->actingAs($user)
        ->get(route('admin.dashboard'))
        ->assertInertia(fn ($page) => $page
            ->where('auth.permissions', [
                'articles.create',
                'articles.edit_own',
                'articles.submit',
                'media.manage_own',
                'media.upload',
            ]),
        );
});
