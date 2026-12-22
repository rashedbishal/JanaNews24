<?php

use App\Domains\BreakingNews\Http\Requests\Admin\SaveBreakingNewsRequest;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Engagement\Http\Requests\Public\StoreCommentRequest;
use App\Domains\Engagement\Http\Requests\Public\SubscribeToNewsletterRequest;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Models\User;
use App\Domains\Readers\Http\Requests\ReaderProfileUpdateRequest;
use App\Domains\Readers\Http\Requests\ReaderRegisterRequest;
use App\Domains\Settings\Http\Requests\Public\ContactRequest;
use App\Domains\Settings\Models\SiteSetting;
use App\Domains\Settings\Services\PublicSiteSettings;
use App\Support\Bangla\BanglaFormatter;
use Database\Seeders\SiteSettingSeeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Lang;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * @return list<string>
 */
function translationLeafKeys(array $values, string $prefix = ''): array
{
    $keys = [];

    foreach ($values as $key => $value) {
        $path = $prefix === '' ? (string) $key : $prefix.'.'.$key;

        if (is_array($value)) {
            $keys = [...$keys, ...translationLeafKeys($value, $path)];

            continue;
        }

        $keys[] = $path;
    }

    return $keys;
}

/**
 * @return list<string>
 */
function formRequestPaths(): array
{
    $paths = [];

    foreach ([app_path('Domains'), app_path('Http/Requests')] as $root) {
        if (! is_dir($root)) {
            continue;
        }

        $iterator = new RecursiveIteratorIterator(
            new RecursiveDirectoryIterator($root, RecursiveDirectoryIterator::SKIP_DOTS),
        );

        foreach ($iterator as $file) {
            if ($file->isFile() && str_ends_with($file->getFilename(), 'Request.php')) {
                $paths[] = $file->getPathname();
            }
        }
    }

    sort($paths);

    return $paths;
}

it('keeps every PHP translation tree in bilingual parity with no empty values', function (): void {
    $englishFiles = glob(lang_path('en/*.php')) ?: [];
    $banglaFiles = glob(lang_path('bn/*.php')) ?: [];
    $englishNames = array_map('basename', $englishFiles);
    $banglaNames = array_map('basename', $banglaFiles);
    sort($englishNames);
    sort($banglaNames);

    expect($englishNames)->toBe($banglaNames);

    foreach ($englishNames as $file) {
        $english = require lang_path('en/'.$file);
        $bangla = require lang_path('bn/'.$file);
        $englishKeys = translationLeafKeys($english);
        $banglaKeys = translationLeafKeys($bangla);
        sort($englishKeys);
        sort($banglaKeys);

        expect($englishKeys)->toBe($banglaKeys);

        foreach (['en' => $english, 'bn' => $bangla] as $locale => $translations) {
            $emptyValues = [];
            array_walk_recursive($translations, static function (mixed $value, string|int $key) use (&$emptyValues): void {
                if (! is_string($value) || trim($value) === '') {
                    $emptyValues[] = (string) $key;
                }
            });

            expect($emptyValues)->toBe([], "Empty translation in {$locale}/{$file}");
        }
    }
});

it('keeps validation text out of Form Requests and ties numeric limits to translated placeholders', function (): void {
    $hardcoded = [];

    foreach (formRequestPaths() as $path) {
        $source = (string) file_get_contents($path);

        if (preg_match('/[\p{Bengali}]/u', $source) === 1) {
            $hardcoded[] = str_replace(base_path().'/', '', $path);
        }
    }

    expect($hardcoded)->toBe([]);

    $limitCases = [
        [ContactRequest::class, 'NAME_MAX', 'name', 'requests.contact.name_max'],
        [ContactRequest::class, 'EMAIL_MAX', 'email', 'requests.contact.email_max'],
        [ContactRequest::class, 'MESSAGE_MAX', 'message', 'requests.contact.message_max'],
        [StoreCommentRequest::class, 'BODY_MAX', 'body', 'requests.comment.body_max'],
        [StoreCommentRequest::class, 'GUEST_NAME_MAX', 'name', 'requests.comment.name_max'],
        [StoreCommentRequest::class, 'GUEST_EMAIL_MAX', 'email', 'requests.comment.email_max'],
        [SubscribeToNewsletterRequest::class, 'EMAIL_MAX', 'email', 'newsletter.validation.email_max'],
        [SubscribeToNewsletterRequest::class, 'NAME_MAX', 'name', 'newsletter.validation.name_max'],
        [ReaderRegisterRequest::class, 'NAME_MAX', 'name', 'requests.reader_register.name_max'],
        [ReaderProfileUpdateRequest::class, 'NAME_MAX', 'name', 'requests.reader_profile.name_max'],
        [ReaderProfileUpdateRequest::class, 'PHONE_MAX', 'phone', 'requests.reader_profile.phone_max'],
        [SaveBreakingNewsRequest::class, 'HEADLINE_MAX', 'headline_override', 'requests.breaking_news.headline_max'],
    ];

    foreach ($limitCases as [$requestClass, $constant, $field, $translationKey]) {
        $source = (string) file_get_contents((new ReflectionClass($requestClass))->getFileName());
        $limit = constant($requestClass.'::'.$constant);
        $rule = $field.'.max';

        expect($source)->toContain("'max:'.self::{$constant}")
            ->and($source)->toContain("'{$rule}'")
            ->and($source)->toContain($translationKey)
            ->and($source)->toContain("'max' => self::{$constant}");

        foreach (['en', 'bn'] as $locale) {
            $template = Lang::get($translationKey, [], $locale);
            $message = Lang::get($translationKey, ['max' => $limit], $locale);

            expect($template)->toContain(':max')
                ->and(preg_match('/\d/', $template))->toBe(0)
                ->and($message)->toContain((string) $limit);
        }
    }
});

it('renders breaking headline and public comment limits from their Form Request constants', function (): void {
    $staff = grantAdminPermissions(
        User::factory()->create(['ui_locale' => 'en']),
        AdminPermission::BreakingNewsView,
        AdminPermission::BreakingNewsCreate,
    );
    $article = Article::factory()->create([
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);

    $this->actingAs($staff)
        ->post(route('admin.breaking-news.store'), [
            'article_id' => $article->getKey(),
            'headline_override' => str_repeat('x', 121),
            'is_active' => true,
        ])
        ->assertSessionHasErrors([
            'headline_override' => 'The alternate headline may not exceed 120 characters.',
        ]);

    $banglaStaff = grantAdminPermissions(
        User::factory()->create(['ui_locale' => 'bn']),
        AdminPermission::BreakingNewsView,
        AdminPermission::BreakingNewsCreate,
    );
    $this->actingAs($banglaStaff)
        ->post(route('admin.breaking-news.store'), [
            'article_id' => $article->getKey(),
            'headline_override' => str_repeat('x', 121),
            'is_active' => true,
        ])
        ->assertSessionHasErrors([
            'headline_override' => 'বিকল্প শিরোনাম 120 অক্ষরের বেশি হতে পারবে না।',
        ]);

    $this->withCookie('admin_locale', 'en')
        ->post(route('public.comments.store', ['id' => $article->getKey()]), [
            'name' => 'Reader',
            'email' => 'reader@example.test',
            'body' => str_repeat('x', 1501),
            'website' => '',
        ])
        ->assertSessionHasErrors([
            'body' => 'মন্তব্য 1500 অক্ষরের বেশি হতে পারবে না।',
        ]);
});

it('uses the admin locale cookie for login validation and forces public validation to Bangla', function (): void {
    $this->withCookie('admin_locale', 'en')
        ->from(route('login'))
        ->post(route('login.store'), ['email' => '', 'password' => ''])
        ->assertSessionHasErrors([
            'login' => 'The login field is required.',
        ]);

    $this->withCookie('admin_locale', 'bn')
        ->from(route('login'))
        ->post(route('login.store'), ['email' => '', 'password' => ''])
        ->assertSessionHasErrors([
            'login' => 'লগইন পূরণ করতে হবে।',
        ]);

    $article = Article::factory()->create([
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    $this->withCookie('admin_locale', 'en')
        ->post(route('public.comments.store', ['id' => $article->getKey()]), [
            'name' => 'Reader',
            'email' => 'reader@example.test',
            'body' => str_repeat('x', StoreCommentRequest::BODY_MAX + 1),
        ])
        ->assertSessionHasErrors([
            'body' => 'মন্তব্য 1500 অক্ষরের বেশি হতে পারবে না।',
        ]);
});

it('shares and caches public numeral settings and invalidates the cache on save', function (): void {
    $this->seed(SiteSettingSeeder::class);
    Cache::forget(PublicSiteSettings::CACHE_KEY);
    $settings = app(PublicSiteSettings::class);

    expect($settings->get()['numerals'])->toBe('bn');

    $staff = grantAdminPermissions(
        User::factory()->create(['ui_locale' => 'en']),
        AdminPermission::SettingsView,
        AdminPermission::SettingsEdit,
    );

    $this->actingAs($staff)
        ->put(route('admin.settings.update'), [
            'group' => 'display',
            'settings' => [
                'display' => [
                    'numerals' => 'en',
                    'secondary_calendar' => true,
                ],
            ],
        ])
        ->assertRedirect(route('admin.settings.index'));

    expect($settings->get()['numerals'])->toBe('en');
});

it('exposes English numerals on public home and article pages while preserving machine timestamps', function (): void {
    $this->seed(SiteSettingSeeder::class);
    Cache::forget(PublicSiteSettings::CACHE_KEY);
    $staff = grantAdminPermissions(
        User::factory()->create(['ui_locale' => 'en']),
        AdminPermission::SettingsView,
        AdminPermission::SettingsEdit,
    );
    $this->actingAs($staff)
        ->put(route('admin.settings.update'), [
            'group' => 'display',
            'settings' => [
                'display' => [
                    'numerals' => 'en',
                    'secondary_calendar' => true,
                ],
            ],
        ])
        ->assertRedirect(route('admin.settings.index'));

    $publishedAt = Carbon::parse('2026-12-10T08:30:00Z');
    $article = Article::factory()->create([
        'status' => ArticleStatus::Published,
        'published_at' => $publishedAt,
    ]);

    $this->withCookie('admin_locale', 'en')
        ->get(route('public.home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('publicSite.numerals', 'en')
            ->where('publicSite.server_time', fn (string $time): bool => preg_match('/^[0-9T:+.Z-]+$/', $time) === 1));

    $this->withCookie('admin_locale', 'en')
        ->get(route('public.articles.show', [
            'id' => $article->getKey(),
            'slug' => $article->slug,
        ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('publicSite.numerals', 'en')
            ->where('article.published_at', $publishedAt->toIso8601String()));

    $formattedDate = app(BanglaFormatter::class)->date($publishedAt);
    expect($formattedDate)->toContain('10 ডিসেম্বর 2026')
        ->and(preg_match('/[০-৯]/u', $formattedDate))->toBe(0)
        ->and($publishedAt->toIso8601String())->toMatch('/[0-9]/');
});

it('deletes the retired day-period setting idempotently and does not restore it on rollback', function (): void {
    SiteSetting::query()->create([
        'setting_key' => 'display.day_periods',
        'setting_value' => '[]',
    ]);

    $migration = require base_path(
        'database/migrations/2026_12_22_000002_remove_day_periods_site_setting.php',
    );
    $migration->up();
    $migration->up();

    expect(DB::table('site_settings')->where('setting_key', 'display.day_periods')->exists())->toBeFalse();

    $migration->down();

    expect(DB::table('site_settings')->where('setting_key', 'display.day_periods')->exists())->toBeFalse();
});
