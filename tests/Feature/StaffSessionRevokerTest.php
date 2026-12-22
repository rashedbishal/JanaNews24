<?php

use App\Domains\Identity\Actions\ManageAdminAccounts;
use App\Domains\Identity\Models\User;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

beforeEach(function (): void {
    config()->set('session.driver', 'database');
});

it('logs a warning for non-database sessions and relies on the next-request check', function (): void {
    config()->set('session.driver', 'file');
    Log::spy();
    $actor = User::factory()->create();
    $target = User::factory()->create();
    $this->actingAs($actor);

    app(ManageAdminAccounts::class)->setActive($target, false);

    Log::shouldHaveReceived('warning')->once();

    $target->refresh();
    $this->actingAs($target)
        ->get('/admin')
        ->assertRedirect(route('login'));

    expect(Auth::guard('web')->check())->toBeFalse();
});

it('removes database sessions on deactivate, delete and password reset', function (): void {
    $actor = User::factory()->create();
    $target = User::factory()->create();
    $unrelated = User::factory()->create();
    $this->actingAs($actor);

    foreach ([$target, $unrelated] as $user) {
        DB::table('sessions')->insert([
            'id' => 'session-'.$user->getKey(),
            'user_id' => $user->getKey(),
            'ip_address' => '127.0.0.1',
            'user_agent' => 'test',
            'payload' => 'payload',
            'last_activity' => now()->timestamp,
        ]);
    }

    $manager = app(ManageAdminAccounts::class);
    $manager->setActive($target, false);

    expect(DB::table('sessions')->where('user_id', $target->getKey())->exists())
        ->toBeFalse()
        ->and(DB::table('sessions')->where('user_id', $unrelated->getKey())->exists())
        ->toBeTrue();

    $manager->setActive($target, true);
    $manager->resetPassword($target, 'new-password');

    expect(DB::table('sessions')->where('user_id', $target->getKey())->exists())
        ->toBeFalse();

    $manager->delete($target);

    expect(DB::table('sessions')->where('user_id', $target->getKey())->exists())
        ->toBeFalse()
        ->and(DB::table('sessions')->where('user_id', $unrelated->getKey())->exists())
        ->toBeTrue();
});
