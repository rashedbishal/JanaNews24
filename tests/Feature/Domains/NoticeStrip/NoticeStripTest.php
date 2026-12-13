<?php

use App\Domains\Audit\Models\AuditLog;
use App\Domains\Identity\Models\Permission;
use App\Domains\Identity\Models\Role;
use App\Domains\Identity\Models\User;
use App\Domains\Identity\Services\PermissionResolver;
use App\Domains\NoticeStrip\Enums\NoticeStripStatus;
use App\Domains\NoticeStrip\Models\NoticeStrip;
use App\Domains\NoticeStrip\Services\NoticeStripLiveList;
use App\Domains\NoticeStrip\Support\NoticeStripSchema;
use Carbon\CarbonImmutable;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

function noticeDocument(string $text = 'সতর্কবার্তা'): array
{
    return [
        'type' => 'doc',
        'content' => [
            [
                'type' => 'paragraph',
                'content' => [['type' => 'text', 'text' => $text]],
            ],
        ],
    ];
}

function noticeManager(): User
{
    $user = User::factory()->create();
    $role = Role::query()->where('name', 'super_admin')->firstOrFail();
    $user->roles()->attach($role, ['assigned_at' => now()]);
    app(PermissionResolver::class)->forgetForUser($user);

    return $user;
}

beforeEach(function (): void {
    $this->seed([
        PermissionSeeder::class,
        RoleSeeder::class,
        RolePermissionSeeder::class,
    ]);
});

it('restricts notice strip routes to users with the manage permission', function (): void {
    $this->actingAs(User::factory()->create())
        ->get(route('admin.notice-strips.index'))
        ->assertForbidden();

    $this->actingAs(noticeManager())
        ->get(route('admin.notice-strips.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/notice-strips/index')
            ->has('items', 0));
});

it('validates a single inline paragraph and only allows safe link schemes', function (): void {
    $schema = app(NoticeStripSchema::class);
    $valid = [
        'type' => 'doc',
        'content' => [[
            'type' => 'paragraph',
            'content' => [
                ['type' => 'text', 'text' => 'নোটিশ ', 'marks' => [['type' => 'bold']]],
                [
                    'type' => 'text',
                    'text' => 'আরও জানুন',
                    'marks' => [[
                        'type' => 'link',
                        'attrs' => [
                            'href' => 'https://example.com',
                            'target' => '_blank',
                            'rel' => 'noopener noreferrer',
                        ],
                    ]],
                ],
            ],
        ]],
    ];

    $schema->validate($valid);

    foreach ([
        ['type' => 'doc', 'content' => [
            ['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => 'one']]],
            ['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => 'two']]],
        ]],
        ['type' => 'doc', 'content' => [['type' => 'heading', 'content' => [['type' => 'text', 'text' => 'title']]]]],
        ['type' => 'doc', 'content' => [['type' => 'paragraph', 'content' => [['type' => 'hardBreak']]]]],
        ['type' => 'doc', 'content' => [['type' => 'paragraph', 'attrs' => ['class' => 'unsafe'], 'content' => [['type' => 'text', 'text' => 'x']]]]],
        [
            'type' => 'doc',
            'content' => [[
                'type' => 'paragraph',
                'content' => [[
                    'type' => 'text',
                    'text' => 'link',
                    'marks' => [[
                        'type' => 'link',
                        'attrs' => ['href' => 'javascript:alert(1)'],
                    ]],
                ]],
            ]],
        ],
        ['type' => 'doc', 'content' => [['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => str_repeat('x', 301)]]]]],
    ] as $invalid) {
        expect(fn () => $schema->validate($invalid))->toThrow(InvalidArgumentException::class);
    }
});

it('creates, updates, toggles, reorders and deletes notices transactionally with audit and cache invalidation', function (): void {
    $user = noticeManager();
    $this->actingAs($user);

    Cache::store('redis')->put('notice-strips:live:v1', ['stale'], 30);
    $this->post(route('admin.notice-strips.store'), [
        'message_json' => noticeDocument('প্রথম নোটিশ'),
        'speed' => 'slow',
        'is_active' => true,
        'starts_at' => null,
        'ends_at' => null,
    ])->assertRedirect(route('admin.notice-strips.index'));

    $first = NoticeStrip::query()->where('plain_text', 'প্রথম নোটিশ')->firstOrFail();
    expect($first->created_by)->toBe($user->getKey())
        ->and($first->updated_by)->toBe($user->getKey())
        ->and(Cache::store('redis')->has('notice-strips:live:v1'))->toBeFalse()
        ->and(app(NoticeStripLiveList::class)->forPublic()[0]['text'])->toBe('প্রথম নোটিশ')
        ->and(AuditLog::query()->where('action', 'notice_strip.created')->count())->toBe(1);

    $this->put(route('admin.notice-strips.update', $first), [
        'message_json' => noticeDocument('হালনাগাদ নোটিশ'),
        'speed' => 'fast',
        'is_active' => true,
        'starts_at' => null,
        'ends_at' => null,
    ])->assertRedirect(route('admin.notice-strips.index'));
    expect($first->fresh()->plain_text)->toBe('হালনাগাদ নোটিশ')
        ->and($first->fresh()->speed->value)->toBe('fast');

    $this->patch(route('admin.notice-strips.toggle', $first), ['is_active' => false])
        ->assertRedirect();
    expect($first->fresh()->is_active)->toBeFalse()
        ->and(AuditLog::query()->where('action', 'notice_strip.toggled')->count())->toBe(1);

    $this->post(route('admin.notice-strips.store'), [
        'message_json' => noticeDocument('দ্বিতীয় নোটিশ'),
        'speed' => 'normal',
        'is_active' => true,
        'starts_at' => null,
        'ends_at' => null,
    ])->assertRedirect(route('admin.notice-strips.index'));
    $second = NoticeStrip::query()->where('plain_text', 'দ্বিতীয় নোটিশ')->firstOrFail();

    $this->post(route('admin.notice-strips.reorder'), [
        'order' => [$second->getKey(), $first->getKey()],
    ])->assertRedirect(route('admin.notice-strips.index'));
    expect($second->fresh()->display_order)->toBe(1)
        ->and($first->fresh()->display_order)->toBe(2)
        ->and(AuditLog::query()->where('action', 'notice_strip.reordered')->count())->toBe(1);

    $this->delete(route('admin.notice-strips.destroy', $first))
        ->assertRedirect(route('admin.notice-strips.index'));
    expect(NoticeStrip::query()->whereKey($first->getKey())->exists())->toBeFalse()
        ->and(AuditLog::query()->where('action', 'notice_strip.deleted')->count())->toBe(1);
});

it('rejects invalid time windows while allowing past end times as expired notices', function (): void {
    $user = noticeManager();
    $this->actingAs($user);

    $this->from(route('admin.notice-strips.create'))
        ->post(route('admin.notice-strips.store'), [
            'message_json' => noticeDocument(),
            'speed' => 'normal',
            'is_active' => true,
            'starts_at' => '2026-12-13T10:00:00Z',
            'ends_at' => '2026-12-13T09:00:00Z',
        ])
        ->assertSessionHasErrors('ends_at');

    $past = CarbonImmutable::now('UTC')->subMinute();
    $this->post(route('admin.notice-strips.store'), [
        'message_json' => noticeDocument(),
        'speed' => 'normal',
        'is_active' => true,
        'starts_at' => null,
        'ends_at' => $past->toIso8601String(),
    ])->assertRedirect(route('admin.notice-strips.index'));

    $notice = NoticeStrip::query()->where('ends_at', '<', now())->firstOrFail();
    expect($notice->status())->toBe(NoticeStripStatus::Expired)
        ->and($notice->ends_at?->timezone('UTC')->toIso8601String())
        ->toBe($past->toIso8601String());
});

it('only exposes live notices in display order and caches them briefly', function (): void {
    $now = CarbonImmutable::parse('2026-12-12 12:00:00', 'UTC');
    CarbonImmutable::setTestNow($now);
    Cache::store('redis')->forget('notice-strips:live:v1');

    $visible = NoticeStrip::query()->create([
        'message_json' => noticeDocument('দেখানো হবে'),
        'plain_text' => 'দেখানো হবে',
        'speed' => 'normal',
        'is_active' => true,
        'starts_at' => $now->subMinute(),
        'ends_at' => $now->addMinute(),
        'display_order' => 2,
    ]);
    $first = NoticeStrip::query()->create([
        'message_json' => noticeDocument('আগে দেখানো হবে'),
        'plain_text' => 'আগে দেখানো হবে',
        'speed' => 'slow',
        'is_active' => true,
        'starts_at' => null,
        'ends_at' => null,
        'display_order' => 1,
    ]);
    NoticeStrip::query()->create([
        'message_json' => noticeDocument('নিষ্ক্রিয়'),
        'plain_text' => 'নিষ্ক্রিয়',
        'speed' => 'fast',
        'is_active' => false,
        'display_order' => 3,
    ]);
    NoticeStrip::query()->create([
        'message_json' => noticeDocument('নির্ধারিত'),
        'plain_text' => 'নির্ধারিত',
        'speed' => 'fast',
        'is_active' => true,
        'starts_at' => $now->addMinute(),
        'display_order' => 4,
    ]);
    NoticeStrip::query()->create([
        'message_json' => noticeDocument('মেয়াদ শেষ'),
        'plain_text' => 'মেয়াদ শেষ',
        'speed' => 'fast',
        'is_active' => true,
        'ends_at' => $now->subMinute(),
        'display_order' => 5,
    ]);

    $items = app(NoticeStripLiveList::class)->forPublic();
    expect($items)->toHaveCount(2)
        ->and($items[0]['id'])->toBe($first->getKey())
        ->and($items[1]['id'])->toBe($visible->getKey())
        ->and($items[0]['pixels_per_second'])->toBe(24);

    CarbonImmutable::setTestNow();
});

it('adds its permission idempotently and grants it to the super admin default role', function (): void {
    $migration = require database_path('migrations/2026_12_12_000006_add_notice_strips_manage_permission.php');
    $migration->up();
    $migration->up();

    expect(Permission::query()->where('name', 'notice_strips.manage')->count())->toBe(1);

    $this->seed([
        PermissionSeeder::class,
        RoleSeeder::class,
        RolePermissionSeeder::class,
    ]);
    expect(Role::query()->where('name', 'super_admin')->firstOrFail()->permissions()
        ->where('name', 'notice_strips.manage')->exists())->toBeTrue()
        ->and(DB::table('role_permissions')->whereIn(
            'permission_id',
            Permission::query()->where('name', 'notice_strips.manage')->select('id'),
        )->count())->toBe(1);
});
