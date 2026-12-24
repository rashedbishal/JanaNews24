<?php

use App\Domains\Identity\Models\User;
use Illuminate\Support\Facades\DB;

it('removes staff-management routes while preserving administrator pages', function (): void {
    $user = User::factory()->create();
    DB::table('user_permissions')->insert([
        ['user_id' => $user->getKey(), 'permission' => 'articles.view', 'created_at' => now()],
        ['user_id' => $user->getKey(), 'permission' => 'contributors.view', 'created_at' => now()],
        ['user_id' => $user->getKey(), 'permission' => 'audit_logs.view', 'created_at' => now()],
    ]);

    $this->actingAs($user);

    $this->get('/admin/users')->assertNotFound();
    $this->get('/admin/users/create')->assertNotFound();
    $this->get(route('admin.settings.profile.edit'))
        ->assertRedirect(route('admin.personal-settings.index'));
    $this->get(route('admin.articles.index'))->assertOk();
    $this->get(route('admin.contributors.index'))->assertOk();
    $this->get(route('admin.audit-logs.index'))->assertOk();
});
