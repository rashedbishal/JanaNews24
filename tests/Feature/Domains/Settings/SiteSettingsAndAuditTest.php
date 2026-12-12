<?php

use App\Domains\Audit\Models\AuditLog;
use App\Domains\Identity\Models\Permission;
use App\Domains\Identity\Models\Role;
use App\Domains\Identity\Models\User;
use App\Domains\Identity\Services\PermissionResolver;
use App\Domains\Settings\Models\SiteSetting;
use App\Mail\ContactMessage;
use Database\Seeders\PermissionSeeder;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Mail;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->seed(PermissionSeeder::class);
});

function grantStaffPermissions(User $user, string ...$names): void
{
    $role = Role::query()->create([
        'name' => 'test_role_'.$user->getKey(),
        'display_name' => 'Test role',
    ]);
    $role->permissions()->attach(
        Permission::query()->whereIn('name', $names)->pluck('id')->all(),
    );
    $user->roles()->attach($role, [
        'assigned_by' => null,
        'assigned_at' => now(),
    ]);
    app(PermissionResolver::class)->forgetForUser($user);
}

it('gates audit and site settings and writes audited updates that invalidate public caches', function (): void {
    SiteSetting::query()->create([
        'setting_key' => 'site.name',
        'setting_value' => 'JanaNews24',
    ]);
    $user = User::factory()->create(['email_verified_at' => now()]);
    app(PermissionResolver::class)->forgetForUser($user);

    $this->actingAs($user)
        ->get(route('admin.settings.index'))
        ->assertForbidden();
    $this->get(route('admin.audit-logs.index'))
        ->assertForbidden();

    grantStaffPermissions($user, 'settings.manage', 'audit_logs.view');
    $oldCacheVersion = (int) Cache::get('public:seo-cache-version', 0);

    $this->put(route('admin.settings.update'), [
        'group' => 'site',
        'settings' => [
            'site' => [
                'name' => 'জানা নিউজ ২৪',
                'tagline' => 'সত্যের সংবাদ',
                'logo_media_id' => null,
            ],
        ],
    ])->assertRedirect(route('admin.settings.index'));

    $setting = SiteSetting::query()->where('setting_key', 'site.name')->firstOrFail();
    $auditLog = AuditLog::query()->where('action', 'settings.updated')->firstOrFail();

    expect($setting->setting_value)->toBe('জানা নিউজ ২৪')
        ->and($setting->updated_by)->toBe($user->getKey())
        ->and($auditLog->user_id)->toBe($user->getKey())
        ->and($auditLog->old_values['site.name'])->toBe('JanaNews24')
        ->and($auditLog->new_values['site.name'])->toBe('জানা নিউজ ২৪')
        ->and((int) Cache::get('public:seo-cache-version', 0))->toBeGreaterThan($oldCacheVersion);

    $this->get(route('admin.settings.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/settings/index')
            ->where('settings.site.name', 'জানা নিউজ ২৪'));
});

it('shows filtered append-only audit entries and their old and new values', function (): void {
    $user = User::factory()->create(['email_verified_at' => now()]);
    grantStaffPermissions($user, 'audit_logs.view');
    $this->actingAs($user);

    $log = AuditLog::query()->create([
        'user_id' => $user->getKey(),
        'action' => 'settings.updated',
        'entity_type' => 'site_settings',
        'entity_id' => null,
        'old_values' => ['site.name' => 'Old'],
        'new_values' => ['site.name' => 'New'],
        'created_at' => now(),
    ]);

    $this->get(route('admin.audit-logs.index', [
        'user_id' => $user->getKey(),
        'action' => 'settings.updated',
        'entity_type' => 'site_settings',
        'from' => now()->toDateString(),
        'to' => now()->toDateString(),
    ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/audit-logs/index')
            ->has('logs.data', 1)
            ->where('logs.data.0.id', $log->getKey()));

    $this->get(route('admin.audit-logs.show', ['log' => $log->getKey()]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/audit-logs/show')
            ->where('diff.0.key', 'site.name')
            ->where('diff.0.old', 'Old')
            ->where('diff.0.new', 'New'));

    expect(app('router')->getRoutes()->getByName('admin.audit-logs.show')->methods())
        ->toBe(['GET', 'HEAD']);
});

it('serves static pages at their canonical paths with structured body content', function (): void {
    SiteSetting::query()->create([
        'setting_key' => 'pages.about',
        'setting_value' => [
            'title' => 'আমাদের সম্পর্কে',
            'body' => [
                'type' => 'doc',
                'content' => [[
                    'type' => 'paragraph',
                    'content' => [['type' => 'text', 'text' => 'স্বাধীন সংবাদমাধ্যম']],
                ]],
            ],
        ],
    ]);

    $this->get('/about')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/static-page')
            ->where('page.body.type', 'doc')
            ->where('seo.canonical', route('public.about')));
});

it('sends contact messages to the configured contact email and rejects honeypot submissions', function (): void {
    Mail::fake();
    SiteSetting::query()->create([
        'setting_key' => 'contact',
        'setting_value' => [
            'address' => '',
            'phone' => '',
            'email' => 'desk@example.test',
        ],
    ]);

    $this->post(route('public.contact.store'), [
        'name' => 'পাঠক',
        'email' => 'reader@example.test',
        'message' => 'সংবাদ সম্পর্কে একটি বার্তা',
        'website' => '',
    ])->assertRedirect(route('public.contact'));

    Mail::assertSent(ContactMessage::class, static fn (ContactMessage $mail): bool => $mail->hasTo('desk@example.test'));

    $this->post(route('public.contact.store'), [
        'name' => 'বট',
        'email' => 'bot@example.test',
        'message' => 'spam',
        'website' => 'https://spam.example',
    ])->assertSessionHasErrors('website');

    Mail::assertSent(ContactMessage::class, 1);
});
