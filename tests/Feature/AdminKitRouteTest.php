<?php

use App\Domains\Identity\Models\User;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;

it('renders the UI kit demo only in the local environment', function (): void {
    $user = User::factory()->create();

    app()->detectEnvironment(static fn (): string => 'production');

    $this->actingAs($user)
        ->get(route('admin._kit'))
        ->assertNotFound();

    app()->detectEnvironment(static fn (): string => 'local');

    $this->actingAs($user)
        ->get(route('admin._kit'))
        ->assertInertia(fn ($page) => $page
            ->component('admin/_kit')
            ->where('sortableOrder', ['lead', 'latest', 'sports']),
        );
});

it('stores the demo sortable order in the local session', function (): void {
    $user = User::factory()->create();

    app()->detectEnvironment(static fn (): string => 'local');

    $this->withoutMiddleware(PreventRequestForgery::class)
        ->actingAs($user)
        ->post(route('admin._kit.reorder'), [
            'order' => ['sports', 'lead', 'latest'],
        ])
        ->assertRedirect(route('admin._kit'))
        ->assertSessionHas('admin_ui_kit_sortable_order', [
            'sports',
            'lead',
            'latest',
        ]);
});
