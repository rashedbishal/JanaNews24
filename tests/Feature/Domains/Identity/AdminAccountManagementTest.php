<?php

use App\Domains\Audit\Models\AuditLog;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Enums\StaffRole;
use App\Domains\Identity\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

function makeSuperAdmin(): User
{
    $user = User::factory()->create();
    $user->role = StaffRole::SuperAdmin;
    $user->save();

    return $user;
}

it('provides last-login timestamps for the admin account list', function (): void {
    $superAdmin = makeSuperAdmin();
    $superAdmin->name = 'Z Super Admin';
    $superAdmin->save();
    $lastLogin = now()->subDays(2)->startOfSecond();
    User::factory()->create([
        'name' => 'A Desk Admin',
        'last_login_at' => $lastLogin,
    ]);

    $this->actingAs($superAdmin)
        ->get(route('admin.admin-users.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('admins.0.last_login_at', $lastLogin->toIso8601String())
            ->where('admins.1.last_login_at', null));
});

it('allows only super admins to open admin account management', function (): void {
    $admin = User::factory()->create();

    $this->actingAs($admin)
        ->get(route('admin.admin-users.index'))
        ->assertForbidden();
});

it('creates an admin with only the selected grants and audits creation', function (): void {
    $superAdmin = makeSuperAdmin();

    $this->actingAs($superAdmin)
        ->post(route('admin.admin-users.store'), [
            'name' => 'Desk Admin',
            'email' => 'desk-admin@example.test',
            'phone' => null,
            'designation' => 'News desk',
            'bio' => null,
            'role' => StaffRole::Admin->value,
            'permissions' => [
                AdminPermission::ArticlesCreate->value,
                AdminPermission::CategoriesCreate->value,
            ],
            'password' => 'Password123!Strong',
            'password_confirmation' => 'Password123!Strong',
        ])
        ->assertRedirect();

    $admin = User::query()->where('email', 'desk-admin@example.test')->firstOrFail();

    expect($admin->role)->toBe(StaffRole::Admin)
        ->and($admin->hasPermission(AdminPermission::ArticlesCreate))->toBeTrue()
        ->and($admin->hasPermission(AdminPermission::ArticlesView))->toBeTrue()
        ->and($admin->email_verified_at)->not->toBeNull();

    $created = AuditLog::query()
        ->where('action', 'admin.created')
        ->where('entity_id', $admin->getKey())
        ->firstOrFail();

    expect($created->new_values['permissions'])->toBe(
        AdminPermission::withDependencies([
            AdminPermission::ArticlesCreate,
            AdminPermission::CategoriesCreate,
        ]),
    )->and($created->new_values)->not->toHaveKey('password');
});

it('audits account edits and permission changes with old and new grant lists', function (): void {
    $superAdmin = makeSuperAdmin();
    $admin = User::factory()->create();
    DB::table('user_permissions')->insert([
        'user_id' => $admin->getKey(),
        'permission' => AdminPermission::ArticlesView->value,
        'created_at' => now(),
    ]);

    $this->actingAs($superAdmin)
        ->put(route('admin.admin-users.update', $admin), [
            'name' => 'Updated Desk Admin',
            'email' => $admin->email,
            'phone' => $admin->phone,
            'designation' => 'Editor',
            'bio' => 'Desk profile.',
            'role' => StaffRole::Admin->value,
            'permissions' => [AdminPermission::ArticlesEdit->value],
        ])
        ->assertRedirect();

    $admin->refresh();
    $permissionChange = AuditLog::query()
        ->where('action', 'admin.permissions_changed')
        ->where('entity_id', $admin->getKey())
        ->firstOrFail();

    expect($admin->name)->toBe('Updated Desk Admin')
        ->and($admin->hasPermission(AdminPermission::ArticlesEdit))->toBeTrue()
        ->and($admin->hasPermission(AdminPermission::ArticlesView))->toBeTrue()
        ->and($permissionChange->old_values['permissions'])->toBe([AdminPermission::ArticlesView->value])
        ->and($permissionChange->new_values['permissions'])->toBe(
            AdminPermission::withDependencies([AdminPermission::ArticlesEdit]),
        )
        ->and(AuditLog::query()
            ->where('action', 'admin.updated')
            ->where('entity_id', $admin->getKey())
            ->exists())->toBeTrue();
});

it('prevents demoting, deactivating or deleting the last active super admin', function (): void {
    $superAdmin = makeSuperAdmin();
    $this->actingAs($superAdmin);

    $this->put(route('admin.admin-users.update', $superAdmin), [
        'name' => $superAdmin->name,
        'email' => $superAdmin->email,
        'phone' => $superAdmin->phone,
        'designation' => $superAdmin->designation,
        'bio' => $superAdmin->bio,
        'role' => StaffRole::Admin->value,
        'permissions' => [],
    ])->assertSessionHasErrors('role');

    $this->patch(route('admin.admin-users.deactivate', $superAdmin))
        ->assertSessionHasErrors('account');

    $this->delete(route('admin.admin-users.destroy', $superAdmin))
        ->assertSessionHasErrors('account');

    expect($superAdmin->fresh()->role)->toBe(StaffRole::SuperAdmin)
        ->and($superAdmin->fresh()->is_active)->toBeTrue()
        ->and($superAdmin->fresh()->trashed())->toBeFalse();
});

it('allows changing a super admin while another active super admin remains', function (): void {
    $superAdmin = makeSuperAdmin();
    $secondSuperAdmin = makeSuperAdmin();
    $this->actingAs($superAdmin);

    $this->put(route('admin.admin-users.update', $superAdmin), [
        'name' => $superAdmin->name,
        'email' => $superAdmin->email,
        'phone' => $superAdmin->phone,
        'designation' => $superAdmin->designation,
        'bio' => $superAdmin->bio,
        'role' => StaffRole::Admin->value,
        'permissions' => [AdminPermission::ArticlesView->value],
    ])->assertRedirect();

    $this->patch(route('admin.admin-users.deactivate', $secondSuperAdmin))
        ->assertSessionHasErrors('account');

    expect($superAdmin->fresh()->role)->toBe(StaffRole::Admin)
        ->and($secondSuperAdmin->fresh()->is_active)->toBeTrue();
});

it('allows safe account activation, deactivation, deletion and password reset with audits', function (): void {
    $superAdmin = makeSuperAdmin();
    $admin = User::factory()->create();

    $this->actingAs($superAdmin)
        ->patch(route('admin.admin-users.deactivate', $admin))
        ->assertRedirect();
    $this->patch(route('admin.admin-users.activate', $admin))->assertRedirect();

    $this->put(route('admin.admin-users.password.reset', $admin), [
        'password' => 'AnotherSecure123!',
        'password_confirmation' => 'AnotherSecure123!',
    ])->assertRedirect();

    expect(Hash::check('AnotherSecure123!', $admin->fresh()->password))->toBeTrue()
        ->and(AuditLog::query()->where('action', 'admin.deactivated')->where('entity_id', $admin->getKey())->exists())
        ->toBeTrue()
        ->and(AuditLog::query()->where('action', 'admin.activated')->where('entity_id', $admin->getKey())->exists())
        ->toBeTrue()
        ->and(AuditLog::query()->where('action', 'admin.password_reset')->where('entity_id', $admin->getKey())->exists())
        ->toBeTrue();

    $this->delete(route('admin.admin-users.destroy', $admin))->assertRedirect();

    expect($admin->fresh()->trashed())->toBeTrue()
        ->and(AuditLog::query()->where('action', 'admin.deleted')->where('entity_id', $admin->getKey())->exists())
        ->toBeTrue();
});

it('removes grants when promoting an admin to super admin', function (): void {
    $superAdmin = makeSuperAdmin();
    $admin = User::factory()->create();
    DB::table('user_permissions')->insert([
        'user_id' => $admin->getKey(),
        'permission' => AdminPermission::ArticlesCreate->value,
        'created_at' => now(),
    ]);

    $this->actingAs($superAdmin)
        ->put(route('admin.admin-users.update', $admin), [
            'name' => $admin->name,
            'email' => $admin->email,
            'phone' => $admin->phone,
            'designation' => $admin->designation,
            'bio' => $admin->bio,
            'role' => StaffRole::SuperAdmin->value,
            'permissions' => [],
        ])
        ->assertRedirect();

    expect($admin->fresh()->role)->toBe(StaffRole::SuperAdmin)
        ->and(DB::table('user_permissions')->where('user_id', $admin->getKey())->count())->toBe(0);
});
