<?php

use App\Domains\Identity\Models\User;

it('removes staff-management routes while preserving administrator pages', function (): void {
    $this->actingAs(User::factory()->create());

    $this->get('/admin/users')->assertNotFound();
    $this->get('/admin/users/create')->assertNotFound();
    $this->get(route('admin.settings.profile.edit'))->assertOk();
    $this->get(route('admin.articles.index'))->assertOk();
    $this->get(route('admin.contributors.index'))->assertOk();
    $this->get(route('admin.audit-logs.index'))->assertOk();
});
