<?php

use App\Domains\Identity\Models\Permission;
use App\Domains\Identity\Models\User;
use Database\Seeders\CategorySeeder;
use Database\Seeders\DemoSeeder;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Support\Facades\Hash;

it('seeds a local super admin with every permission', function (): void {
    app()->detectEnvironment(static fn (): string => 'local');

    $this->seed([
        PermissionSeeder::class,
        RoleSeeder::class,
        RolePermissionSeeder::class,
        CategorySeeder::class,
        DemoSeeder::class,
    ]);

    $user = User::query()->where('email', 'super_admin@jananews.test')->firstOrFail();
    $permissionNames = $user->roles()
        ->with('permissions')
        ->get()
        ->flatMap(static fn ($role) => $role->permissions->pluck('name'))
        ->unique()
        ->sort()
        ->values()
        ->all();

    expect(Hash::check('password', $user->password))->toBeTrue()
        ->and($user->hasVerifiedEmail())->toBeTrue()
        ->and($user->two_factor_secret)->toBeNull()
        ->and($permissionNames)->toBe(Permission::query()->orderBy('name')->pluck('name')->all());

    $this->actingAs($user)
        ->get(route('admin.dashboard'))
        ->assertOk();
});
