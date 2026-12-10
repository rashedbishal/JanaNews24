<?php

use App\Domains\Audit\Models\AuditLog;
use App\Domains\Contributors\Models\Contributor;
use App\Domains\Identity\Models\Permission;
use App\Domains\Identity\Models\Role;
use App\Domains\Identity\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

beforeEach(function (): void {
    $this->seed([
        PermissionSeeder::class,
        RoleSeeder::class,
        RolePermissionSeeder::class,
    ]);
});

function createStaffWithRole(string $roleName): User
{
    $user = User::factory()->create();
    $role = Role::query()->where('name', $roleName)->firstOrFail();
    $user->roles()->attach($role, [
        'assigned_by' => null,
        'assigned_at' => now(),
    ]);

    return $user;
}

it('creates a staff user and optional linked contributor profile', function (): void {
    $admin = createStaffWithRole('super_admin');
    $reporterRole = Role::query()->where('name', 'reporter')->firstOrFail();

    $response = $this->actingAs($admin)->post(route('admin.users.store'), [
        'name' => 'নতুন প্রতিবেদক',
        'email' => 'reporter@example.test',
        'phone' => '',
        'designation' => 'প্রতিবেদক',
        'bio' => 'নিউজরুমের প্রতিবেদক।',
        'password' => 'strong-password',
        'password_confirmation' => 'strong-password',
        'roles_submitted' => '1',
        'roles' => [$reporterRole->id],
        'create_contributor' => '1',
        'contributor_type' => 'staff_reporter',
    ]);

    $user = User::query()->where('email', 'reporter@example.test')->firstOrFail();

    $response->assertRedirect(route('admin.users.edit', $user));

    expect($user->roles->modelKeys())->toBe([$reporterRole->id])
        ->and(password_verify('strong-password', $user->password))->toBeTrue()
        ->and(Contributor::query()->where('user_id', $user->id)->firstOrFail())
        ->name->toBe('নতুন প্রতিবেদক')
        ->and(AuditLog::query()->where('action', 'user.created')->where('entity_id', $user->id)->exists())
        ->toBeTrue();
});

it('updates user details and records role assignment changes', function (): void {
    $admin = createStaffWithRole('super_admin');
    $user = User::factory()->create(['phone' => '01700000000']);
    $reporter = Role::query()->where('name', 'reporter')->firstOrFail();
    $editor = Role::query()->where('name', 'sub_editor')->firstOrFail();
    $user->roles()->attach($reporter, ['assigned_at' => now()]);

    $response = $this->actingAs($admin)->put(route('admin.users.update', $user), [
        'name' => 'পরিবর্তিত নাম',
        'email' => $user->email,
        'phone' => $user->phone,
        'designation' => 'সহ-সম্পাদক',
        'bio' => 'হালনাগাদ পরিচিতি',
        'roles_submitted' => '1',
        'roles' => [$editor->id],
    ]);

    $response->assertRedirect(route('admin.users.edit', $user));
    $user->refresh();

    $roleAudit = AuditLog::query()
        ->where('action', 'user.roles_changed')
        ->where('entity_id', $user->id)
        ->firstOrFail();

    expect($user->name)->toBe('পরিবর্তিত নাম')
        ->and($user->roles->modelKeys())->toBe([$editor->id])
        ->and($roleAudit->old_values)->toBe(['roles' => ['reporter']])
        ->and($roleAudit->new_values)->toBe(['roles' => ['sub_editor']]);
});

it('prevents removing the last super admin role', function (): void {
    $admin = createStaffWithRole('super_admin');

    $this->actingAs($admin)
        ->put(route('admin.users.update', $admin), [
            'name' => $admin->name,
            'email' => $admin->email,
            'phone' => $admin->phone,
            'designation' => $admin->designation,
            'bio' => $admin->bio,
            'roles_submitted' => '1',
        ])
        ->assertSessionHasErrors('roles');

    expect($admin->fresh()->roles()->where('name', 'super_admin')->exists())->toBeTrue();
});

it('requires roles management permission to assign admin roles', function (): void {
    $admin = createStaffWithRole('admin');
    $superAdminRole = Role::query()->where('name', 'super_admin')->firstOrFail();

    $this->actingAs($admin)
        ->post(route('admin.users.store'), [
            'name' => 'সীমিত প্রশাসক',
            'email' => 'limited@example.test',
            'password' => 'strong-password',
            'password_confirmation' => 'strong-password',
            'roles_submitted' => '1',
            'roles' => [$superAdminRole->id],
        ])
        ->assertForbidden();

    expect(User::query()->where('email', 'limited@example.test')->exists())->toBeFalse();
});

it('prevents deletion of system roles', function (): void {
    $role = Role::query()->where('name', 'super_admin')->firstOrFail();

    expect(fn () => $role->delete())->toThrow(LogicException::class);
});

it('deactivates another user, audits the change, and deletes their sessions', function (): void {
    $admin = createStaffWithRole('super_admin');
    $user = User::factory()->create();
    $sessionId = Str::random(40);

    DB::table('sessions')->insert([
        'id' => $sessionId,
        'user_id' => $user->id,
        'ip_address' => '127.0.0.1',
        'user_agent' => 'test',
        'payload' => '',
        'last_activity' => now()->timestamp,
    ]);

    $this->actingAs($admin)
        ->patch(route('admin.users.deactivate', $user))
        ->assertRedirect(route('admin.users.index'));

    expect($user->fresh()->is_active)->toBeFalse()
        ->and(DB::table('sessions')->where('id', $sessionId)->exists())->toBeFalse()
        ->and(AuditLog::query()->where('action', 'user.deactivated')->where('entity_id', $user->id)->exists())
        ->toBeTrue();
});

it('does not allow staff to deactivate their own account', function (): void {
    $admin = createStaffWithRole('super_admin');

    $this->actingAs($admin)
        ->patch(route('admin.users.deactivate', $admin))
        ->assertForbidden();

    expect($admin->fresh()->is_active)->toBeTrue();
});

it('searches and filters the user list by role and active status', function (): void {
    $admin = createStaffWithRole('super_admin');
    $reporter = Role::query()->where('name', 'reporter')->firstOrFail();
    $matchingUser = User::factory()->create([
        'name' => 'তালিকাভুক্ত প্রতিবেদক',
        'phone' => '01712345678',
        'is_active' => true,
    ]);
    $matchingUser->roles()->attach($reporter, ['assigned_at' => now()]);

    $inactiveUser = User::factory()->create([
        'name' => 'নিষ্ক্রিয় কর্মী',
        'phone' => '01712345679',
        'is_active' => false,
    ]);
    $inactiveUser->roles()->attach($reporter, ['assigned_at' => now()]);

    $this->actingAs($admin)
        ->get(route('admin.users.index', [
            'search' => '01712345678',
            'role' => $reporter->id,
            'status' => 'active',
        ]))
        ->assertInertia(fn ($page) => $page
            ->has('users.data', 1)
            ->where('users.data.0.id', $matchingUser->id),
        );
});

it('refreshes permissions after role changes and audits role permission updates', function (): void {
    $admin = createStaffWithRole('super_admin');
    $user = createStaffWithRole('reporter');
    $reporter = Role::query()->where('name', 'reporter')->firstOrFail();
    $subEditor = Role::query()->where('name', 'sub_editor')->firstOrFail();

    expect($user->hasPermission('categories.manage'))->toBeFalse();

    $this->actingAs($admin)
        ->put(route('admin.roles.update', $reporter), [
            'permissions_submitted' => '1',
            'permission_ids' => [
                Permission::query()->where('name', 'categories.manage')->value('id'),
            ],
        ])
        ->assertRedirect(route('admin.roles.edit', $reporter));

    expect($user->fresh()->hasPermission('categories.manage'))->toBeTrue()
        ->and(AuditLog::query()->where('action', 'role.permissions_changed')->where('entity_id', $reporter->id)->exists())
        ->toBeTrue();

    $this->actingAs($admin)->put(route('admin.users.update', $user), [
        'name' => $user->name,
        'email' => $user->email,
        'phone' => $user->phone,
        'designation' => $user->designation,
        'bio' => $user->bio,
        'roles_submitted' => '1',
        'roles' => [$subEditor->id],
    ])->assertRedirect();

    expect($user->fresh()->hasPermission('categories.manage'))->toBeFalse();
});
