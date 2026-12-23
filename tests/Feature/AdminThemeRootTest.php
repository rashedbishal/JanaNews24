<?php

use App\Domains\Identity\Models\User;

it('applies the scoped admin theme to the CMS document root', function (): void {
    $this->actingAs(User::factory()->create())
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertSee('class="admin-theme"', false);
});

it('keeps the staff authentication shell outside the CMS theme', function (): void {
    $this->get(route('login'))
        ->assertOk()
        ->assertDontSee('class="admin-theme"', false);
});
