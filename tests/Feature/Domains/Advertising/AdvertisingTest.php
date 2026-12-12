<?php

use App\Domains\Advertising\Enums\AdType;
use App\Domains\Advertising\Models\AdCampaign;
use App\Domains\Advertising\Models\AdPlacement;
use App\Domains\Advertising\Models\Advertisement;
use App\Domains\Advertising\Services\AdResolver;
use App\Domains\Audit\Models\AuditLog;
use App\Domains\Identity\Models\Permission;
use App\Domains\Identity\Models\Role;
use App\Domains\Identity\Models\User;
use App\Domains\Identity\Services\PermissionResolver;
use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Models\Media;
use Database\Seeders\PermissionSeeder;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->seed(PermissionSeeder::class);
    app(AdResolver::class)->clearCache();
});

it('restricts advertising management routes to staff with advertisements.manage', function (): void {
    $unauthorized = User::factory()->create();
    app(PermissionResolver::class)->forgetForUser($unauthorized);

    $this->actingAs($unauthorized)
        ->get(route('admin.advertising.index'))
        ->assertForbidden();

    $this->actingAs($unauthorized)
        ->post(route('admin.advertisements.store'), [
            'title' => 'HTML Ad',
            'ad_type' => AdType::HtmlCode->value,
            'html_code' => '<strong>Ad</strong>',
            'status' => 'active',
        ])
        ->assertForbidden();
});

it('resolves only active ads and placements within their placement and campaign windows', function (): void {
    Cache::forget('ads:placements:v1:home');
    $activeCampaign = AdCampaign::query()->create([
        'name' => 'Active campaign',
        'advertiser_name' => 'Advertiser',
        'start_at' => now()->subDay(),
        'end_at' => now()->addDay(),
        'status' => 'active',
    ]);
    $expiredCampaign = AdCampaign::query()->create([
        'name' => 'Expired campaign',
        'advertiser_name' => 'Advertiser',
        'start_at' => now()->subDays(3),
        'end_at' => now()->subDays(2),
        'status' => 'active',
    ]);
    $image = Media::factory()->create(['media_type' => MediaType::Image]);
    $activeAd = Advertisement::query()->create([
        'campaign_id' => $activeCampaign->getKey(),
        'title' => 'Current sponsor',
        'ad_type' => AdType::ImageBanner,
        'media_id' => $image->getKey(),
        'target_url' => 'https://sponsor.example/',
        'status' => 'active',
    ]);
    $expiredCampaignAd = Advertisement::query()->create([
        'campaign_id' => $expiredCampaign->getKey(),
        'title' => 'Expired campaign sponsor',
        'ad_type' => AdType::HtmlCode,
        'html_code' => '<p>expired</p>',
        'status' => 'active',
    ]);
    $expiredPlacementAd = Advertisement::query()->create([
        'title' => 'Expired placement sponsor',
        'ad_type' => AdType::HtmlCode,
        'html_code' => '<p>expired</p>',
        'status' => 'active',
    ]);
    AdPlacement::query()->create([
        'advertisement_id' => $activeAd->getKey(),
        'placement_key' => 'home_top',
        'page_type' => 'home',
        'is_active' => true,
    ]);
    AdPlacement::query()->create([
        'advertisement_id' => $expiredCampaignAd->getKey(),
        'placement_key' => 'home_top',
        'page_type' => 'home',
        'is_active' => true,
    ]);
    AdPlacement::query()->create([
        'advertisement_id' => $expiredPlacementAd->getKey(),
        'placement_key' => 'home_top',
        'page_type' => 'home',
        'start_at' => now()->subDays(2),
        'end_at' => now()->subDay(),
        'is_active' => true,
    ]);

    $resolved = app(AdResolver::class)->for('home');

    expect($resolved['home_top'])->toHaveCount(1)
        ->and($resolved['home_top'][0]['id'])->toBe($activeAd->getKey())
        ->and($resolved['home_top'][0]['width'])->toBe(1200)
        ->and($resolved['home_top'][0]['height'])->toBe(120)
        ->and($resolved['home_top'][0]['image_url'])->toBe($image->url);

    $this->get('/')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('adPlacements.home_top.0.id', $activeAd->getKey())
            ->where('adPlacements.home_top.0.width', 1200));
});

it('lets advertising managers edit HTML creatives and add audited placements', function (): void {
    $manager = advertisingTestManager();
    $campaign = AdCampaign::query()->create([
        'name' => 'সামার ক্যাম্পেইন',
        'advertiser_name' => 'বাংলা ব্র্যান্ড',
        'status' => 'draft',
    ]);

    $this->actingAs($manager)
        ->get(route('admin.advertising.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/advertising/index')
            ->where('campaigns.0.name', 'সামার ক্যাম্পেইন')
            ->where('placementRegistry.home_top.width', 1200));

    $this->post(route('admin.advertisements.store'), [
        'campaign_id' => $campaign->getKey(),
        'title' => 'HTML creative',
        'ad_type' => AdType::HtmlCode->value,
        'html_code' => '<a href="https://brand.example">বিজ্ঞাপন</a>',
        'status' => 'active',
    ])->assertRedirect();

    $advertisement = Advertisement::query()->where('title', 'HTML creative')->firstOrFail();
    $this->post(route('admin.ad-placements.store'), [
        'advertisement_id' => $advertisement->getKey(),
        'placement_key' => 'article_inline_1',
        'page_type' => 'article',
        'display_order' => 1,
        'is_active' => true,
    ])->assertRedirect();

    expect($advertisement->html_code)->toBe('<a href="https://brand.example">বিজ্ঞাপন</a>')
        ->and($advertisement->ad_type)->toBe(AdType::HtmlCode)
        ->and(AdPlacement::query()->where('advertisement_id', $advertisement->getKey())->exists())->toBeTrue()
        ->and(AuditLog::query()->where('action', 'advertisement.created')->exists())->toBeTrue()
        ->and(AuditLog::query()->where('action', 'ad_placement.created')->exists())->toBeTrue();
});

it('requires valid creative data and rejects non-HTTPS banner links', function (): void {
    $manager = advertisingTestManager();
    $image = Media::factory()->create(['media_type' => MediaType::Image]);

    $this->actingAs($manager)
        ->post(route('admin.advertisements.store'), [
            'title' => 'Invalid banner',
            'ad_type' => AdType::ImageBanner->value,
            'media_id' => $image->getKey(),
            'target_url' => 'http://unsafe.example',
            'status' => 'active',
        ])
        ->assertSessionHasErrors('target_url');

    $this->post(route('admin.advertisements.store'), [
        'title' => 'Missing HTML',
        'ad_type' => AdType::HtmlCode->value,
        'html_code' => '',
        'status' => 'active',
    ])->assertSessionHasErrors('html_code');
});

function advertisingTestManager(): User
{
    $role = Role::query()->create([
        'name' => 'ad-manager-'.Str::lower(Str::random(10)),
        'display_name' => 'Ad manager',
        'is_system' => false,
    ]);
    $role->permissions()->attach(
        Permission::query()->where('name', 'advertisements.manage')->firstOrFail(),
    );
    $user = User::factory()->create();
    $user->roles()->attach($role, ['assigned_at' => now()]);
    app(PermissionResolver::class)->forgetForUser($user);

    return $user;
}
