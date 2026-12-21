<?php

use App\Domains\Audit\Models\AuditLog;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Enums\StaffRole;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Models\Media;
use App\Domains\Settings\Models\SiteSetting;
use App\Mail\ContactMessage;
use Database\Seeders\SiteSettingSeeder;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Inertia\Testing\AssertableInertia as Assert;

it('allows only a super admin to download database and media backups', function (): void {
    $limitedAdmin = grantAdminPermissions(
        User::factory()->create(['email_verified_at' => now()]),
        AdminPermission::SettingsView,
        AdminPermission::SettingsEdit,
    );

    $this->actingAs($limitedAdmin)
        ->get(route('admin.backups.download'))
        ->assertForbidden();

    $superAdmin = User::factory()->create([
        'role' => StaffRole::SuperAdmin,
        'email_verified_at' => now(),
    ]);

    $this->actingAs($superAdmin)
        ->get(route('admin.backups.download'))
        ->assertOk()
        ->assertHeader('Content-Type', 'application/zip');
});

it('allows active staff to view audit and site settings and writes audited updates', function (): void {
    SiteSetting::query()->create([
        'setting_key' => 'site.name',
        'setting_value' => 'JanaNews24',
    ]);
    $user = grantAdminPermissions(
        User::factory()->create(['email_verified_at' => now()]),
        AdminPermission::SettingsView,
        AdminPermission::SettingsEdit,
        AdminPermission::AuditLogsView,
    );

    $this->actingAs($user)
        ->get(route('admin.settings.index'))
        ->assertOk();
    $this->get(route('admin.audit-logs.index'))
        ->assertOk();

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

it('rejects a non-image or deleted media ID as the site logo', function (): void {
    $user = grantAdminPermissions(
        User::factory()->create(),
        AdminPermission::SettingsView,
        AdminPermission::SettingsEdit,
    );
    $video = Media::factory()->create(['media_type' => MediaType::Video]);
    $image = Media::factory()->create();
    $image->delete();

    foreach ([$video, $image] as $media) {
        $this->actingAs($user)
            ->put(route('admin.settings.update'), [
                'group' => 'site',
                'settings' => [
                    'site' => [
                        'name' => 'JanaNews24',
                        'tagline' => '',
                        'logo_media_id' => $media->getKey(),
                    ],
                ],
            ])
            ->assertSessionHasErrors('settings.site.logo_media_id');
    }
});

it('saves every settings tab when optional values are empty', function (): void {
    $this->seed(SiteSettingSeeder::class);
    $user = grantAdminPermissions(
        User::factory()->create(),
        AdminPermission::SettingsView,
        AdminPermission::SettingsEdit,
    );

    $groups = [
        [
            'group' => 'site',
            'settings' => [
                'site' => ['name' => 'JanaNews24', 'tagline' => '', 'logo_media_id' => null],
            ],
        ],
        [
            'group' => 'contact',
            'settings' => [
                'contact' => ['address' => '', 'phone' => '', 'email' => ''],
            ],
        ],
        [
            'group' => 'social',
            'settings' => [
                'social' => ['facebook' => '', 'youtube' => '', 'x' => ''],
            ],
        ],
        [
            'group' => 'seo',
            'settings' => [
                'seo' => ['default_meta_description' => '', 'robots_rules' => ''],
            ],
        ],
        [
            'group' => 'uploads',
            'settings' => [
                'uploads' => ['max_image_mb' => 10, 'max_video_mb' => 200],
            ],
        ],
        [
            'group' => 'comments',
            'settings' => ['comments' => ['enabled' => false]],
        ],
        [
            'group' => 'display',
            'settings' => [
                'display' => ['numerals' => 'bn', 'secondary_calendar' => false],
            ],
        ],
        [
            'group' => 'pages',
            'settings' => [
                'pages' => [
                    'about' => ['title' => '', 'body' => null],
                    'contact' => ['title' => '', 'body' => null],
                    'editorial_policy' => ['title' => '', 'body' => null],
                    'privacy_policy' => ['title' => '', 'body' => null],
                ],
            ],
        ],
    ];

    foreach ($groups as $payload) {
        $this->actingAs($user)
            ->put(route('admin.settings.update'), $payload)
            ->assertRedirect(route('admin.settings.index'));
    }

    $this->get(route('admin.settings.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('settings.site.tagline', '')
            ->where('settings.site.logo_media_id', null)
            ->where('settings.contact.address', '')
            ->where('settings.contact.phone', '')
            ->where('settings.contact.email', '')
            ->where('settings.social.facebook', '')
            ->where('settings.social.youtube', '')
            ->where('settings.social.x', '')
            ->where('settings.seo.default_meta_description', '')
            ->where('settings.seo.robots_rules', '')
            ->where('settings.uploads.max_image_mb', 10)
            ->where('settings.uploads.max_video_mb', 200)
            ->where('settings.comments.enabled', false)
            ->where('settings.display.numerals', 'bn')
            ->where('settings.display.secondary_calendar', false)
            ->where('settings.pages.about.title', '')
            ->where('settings.pages.about.body.type', 'doc')
            ->where('settings.pages.about.body.content.0.type', 'paragraph'));
});

it('clears the existing logo and default SEO description, audits the change, and renders the public home page', function (): void {
    $this->seed(SiteSettingSeeder::class);
    $user = grantAdminPermissions(
        User::factory()->create(),
        AdminPermission::SettingsView,
        AdminPermission::SettingsEdit,
    );
    $logo = Media::factory()->create();

    foreach ([
        'site.tagline' => 'সংবাদের নির্ভরযোগ্য ঠিকানা',
        'site.logo_media_id' => $logo->getKey(),
        'seo.default_meta_description' => 'আগের মেটা বর্ণনা',
    ] as $key => $value) {
        $setting = SiteSetting::query()->where('setting_key', $key)->firstOrFail();
        $setting->setting_value = $value;
        $setting->save();
    }

    $oldCacheVersion = (int) Cache::get('public:seo-cache-version', 0);

    $this->actingAs($user)
        ->put(route('admin.settings.update'), [
            'group' => 'site',
            'settings' => [
                'site' => [
                    'name' => 'JanaNews24',
                    'tagline' => '',
                    'logo_media_id' => null,
                ],
            ],
        ])
        ->assertRedirect(route('admin.settings.index'));

    $siteAudit = AuditLog::query()->where('action', 'settings.updated')->sole();

    $this->put(route('admin.settings.update'), [
        'group' => 'seo',
        'settings' => [
            'seo' => ['default_meta_description' => '', 'robots_rules' => ''],
        ],
    ])->assertRedirect(route('admin.settings.index'));

    expect(SiteSetting::query()->where('setting_key', 'site.tagline')->value('setting_value'))->toBe('')
        ->and(SiteSetting::query()->where('setting_key', 'site.logo_media_id')->value('setting_value'))->toBeNull()
        ->and(DB::table('site_settings')->where('setting_key', 'site.logo_media_id')->value('setting_value'))->toBe('null')
        ->and(SiteSetting::query()
            ->where('setting_key', 'seo.default_meta_description')
            ->value('setting_value'))->toBe('')
        ->and(Media::query()->whereKey($logo->getKey())->exists())->toBeTrue()
        ->and((int) Cache::get('public:seo-cache-version', 0))->toBeGreaterThan($oldCacheVersion);

    $seoAudit = AuditLog::query()
        ->where('action', 'settings.updated')
        ->latest('id')
        ->firstOrFail();

    expect($siteAudit->new_values['site.tagline'])->toBe('')
        ->and($siteAudit->new_values['site.logo_media_id'])->toBeNull()
        ->and($seoAudit->new_values['seo.default_meta_description'])->toBe('');

    $this->get(route('admin.settings.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('settings.site.tagline', '')
            ->where('settings.site.logo_media_id', null)
            ->where('settings.seo.default_meta_description', ''));

    $this->get(route('public.home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('publicSite.tagline', '')
            ->where('publicSite.logo_url', null)
            ->where('publicSite.default_meta_description', '')
            ->where('seo.description', '')
            ->where('seo.image', null));
});

it('keeps the site name and upload limits required', function (): void {
    $user = grantAdminPermissions(
        User::factory()->create(),
        AdminPermission::SettingsView,
        AdminPermission::SettingsEdit,
    );

    $this->actingAs($user)
        ->put(route('admin.settings.update'), [
            'group' => 'site',
            'settings' => [
                'site' => ['name' => '', 'tagline' => '', 'logo_media_id' => null],
            ],
        ])
        ->assertSessionHasErrors('settings.site.name');

    $this->put(route('admin.settings.update'), [
        'group' => 'uploads',
        'settings' => [
            'uploads' => ['max_image_mb' => null, 'max_video_mb' => 200],
        ],
    ])->assertSessionHasErrors('settings.uploads.max_image_mb');
});

it('shows filtered append-only audit entries and their old and new values', function (): void {
    $user = grantAdminPermissions(
        User::factory()->create(['email_verified_at' => now()]),
        AdminPermission::AuditLogsView,
    );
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

it('keeps historical two-factor audit actions visible as raw action names', function (): void {
    $user = grantAdminPermissions(
        User::factory()->create(['email_verified_at' => now()]),
        AdminPermission::AuditLogsView,
    );
    $this->actingAs($user);

    $log = AuditLog::query()->create([
        'user_id' => $user->getKey(),
        'action' => 'staff.2fa.reset',
        'entity_type' => 'users',
        'entity_id' => $user->getKey(),
        'old_values' => ['enabled' => true],
        'new_values' => ['enabled' => false],
        'created_at' => now(),
    ]);

    $this->get(route('admin.audit-logs.show', ['log' => $log->getKey()]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/audit-logs/show')
            ->where('log.action', 'staff.2fa.reset'));
});

it('removes the 2FA security settings group while retaining other site settings', function (): void {
    $user = grantAdminPermissions(
        User::factory()->create(['email_verified_at' => now()]),
        AdminPermission::SettingsView,
        AdminPermission::SettingsEdit,
    );
    $this->actingAs($user);

    $this->get(route('admin.settings.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/settings/index')
            ->missing('settings.security')
            ->has('settings.site'));

    $this->put(route('admin.settings.update'), [
        'group' => 'security',
        'settings' => ['security' => []],
    ])->assertSessionHasErrors('group');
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
