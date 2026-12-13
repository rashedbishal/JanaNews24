<?php

use App\Domains\Audit\Models\AuditLog;
use App\Domains\Contributors\Models\Contributor;
use App\Domains\Identity\Actions\ChangeUserStatus;
use App\Domains\Identity\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

it('creates a staff user and optional linked contributor profile', function (): void {
    $admin = User::factory()->create();

    $response = $this->actingAs($admin)->post(route('admin.users.store'), [
        'name' => 'নতুন প্রতিবেদক',
        'email' => 'reporter@example.test',
        'phone' => '',
        'designation' => 'প্রতিবেদক',
        'bio' => 'নিউজরুমের প্রতিবেদক।',
        'password' => 'strong-password',
        'password_confirmation' => 'strong-password',
        'create_contributor' => '1',
        'contributor_type' => 'staff_reporter',
    ]);

    $user = User::query()->where('email', 'reporter@example.test')->firstOrFail();

    $response->assertRedirect(route('admin.users.edit', $user));

    expect(password_verify('strong-password', $user->password))->toBeTrue()
        ->and(Contributor::query()->where('user_id', $user->id)->firstOrFail())
        ->name->toBe('নতুন প্রতিবেদক')
        ->and(AuditLog::query()->where('action', 'user.created')->where('entity_id', $user->id)->exists())
        ->toBeTrue();
});

it('updates user details and audits the changed fields', function (): void {
    $admin = User::factory()->create();
    $user = User::factory()->create(['phone' => '01700000000']);

    $response = $this->actingAs($admin)->put(route('admin.users.update', $user), [
        'name' => 'পরিবর্তিত নাম',
        'email' => $user->email,
        'phone' => $user->phone,
        'designation' => 'সহ-সম্পাদক',
        'bio' => 'হালনাগাদ পরিচিতি',
    ]);

    $response->assertRedirect(route('admin.users.edit', $user));

    expect($user->fresh()->name)->toBe('পরিবর্তিত নাম')
        ->and(AuditLog::query()->where('action', 'user.updated')
            ->where('entity_id', $user->id)
            ->exists())->toBeTrue();
});

it('deactivates another user, audits the change, and deletes their sessions', function (): void {
    $admin = User::factory()->create();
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
    $admin = User::factory()->create();

    $this->actingAs($admin)
        ->patch(route('admin.users.deactivate', $admin))
        ->assertForbidden();

    expect($admin->fresh()->is_active)->toBeTrue();
});

it('prevents deactivating the last active staff account', function (): void {
    $inactiveActor = User::factory()->create(['is_active' => false]);
    $lastActiveUser = User::factory()->create();

    expect(fn () => app(ChangeUserStatus::class)->handle($inactiveActor, $lastActiveUser, false))
        ->toThrow(ValidationException::class);

    expect($lastActiveUser->fresh()->is_active)->toBeTrue();
});

it('searches and filters the staff list by name and active status', function (): void {
    $admin = User::factory()->create();
    $matchingUser = User::factory()->create([
        'name' => 'তালিকাভুক্ত প্রতিবেদক',
        'phone' => '01712345678',
        'is_active' => true,
    ]);
    User::factory()->create([
        'name' => 'নিষ্ক্রিয় কর্মী',
        'phone' => '01712345679',
        'is_active' => false,
    ]);

    $this->actingAs($admin)
        ->get(route('admin.users.index', [
            'search' => '01712345678',
            'status' => 'active',
        ]))
        ->assertInertia(fn ($page) => $page
            ->has('users.data', 1)
            ->where('users.data.0.id', $matchingUser->id));
});
