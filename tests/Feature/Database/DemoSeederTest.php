<?php

use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;
use Database\Seeders\CategorySeeder;
use Database\Seeders\DemoSeeder;
use Illuminate\Support\Facades\Hash;

it('seeds one verified local administrator and demo articles', function (): void {
    app()->detectEnvironment(static fn (): string => 'local');

    $this->seed([
        CategorySeeder::class,
        DemoSeeder::class,
    ]);

    $user = User::query()->where('email', 'admin@example.com')->firstOrFail();

    expect(Hash::check('password', $user->password))->toBeTrue()
        ->and($user->hasVerifiedEmail())->toBeTrue()
        ->and($user->two_factor_secret)->toBeNull()
        ->and(Article::query()->where('author_id', $user->getKey())->count())->toBe(10)
        ->and(User::query()->count())->toBe(1);

    $user->forceFill(['password' => 'operator-password'])->save();
    $this->seed(DemoSeeder::class);

    expect(Hash::check('operator-password', $user->fresh()->password))->toBeTrue()
        ->and(User::query()->count())->toBe(1)
        ->and(Article::query()->where('author_id', $user->getKey())->count())->toBe(10);

    $this->actingAs($user)
        ->get(route('admin.dashboard'))
        ->assertOk();
});
