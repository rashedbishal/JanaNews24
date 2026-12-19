<?php

use App\Domains\Advertising\Enums\AdType;
use App\Domains\Advertising\Models\AdCampaign;
use App\Domains\Advertising\Models\AdPlacement;
use App\Domains\Advertising\Models\Advertisement;
use App\Domains\Advertising\Services\AdResolver;
use App\Domains\Audit\Models\AuditLog;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Models\Media;
use Illuminate\Support\Facades\Cache;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    app(AdResolver::class)->clearCache();
});

it('allows advertising managers to manage advertising', function (): void {
    $manager = advertisingTestManager();

    $this->actingAs($manager)
        ->get(route('admin.advertising.index'))
        ->assertOk();

    $this->actingAs($manager)
        ->post(route('admin.advertisements.store'), [
            'title' => 'HTML Ad',
            'ad_type' => AdType::HtmlCode->value,
            'html_code' => '<strong>Ad</strong>',
            'status' => 'active',
        ])
        ->assertRedirect();
});

it('resolves only active ads and placements within their placement and campaign windows', function (): void {
    Cache::forget('ads:placements:v2:home');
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

it('rejects non-image media IDs for image banner creatives', function (): void {
    $manager = advertisingTestManager();
    $video = Media::factory()->create(['media_type' => MediaType::Video]);

    $this->actingAs($manager)
        ->post(route('admin.advertisements.store'), [
            'title' => 'Video banner',
            'ad_type' => AdType::ImageBanner->value,
            'media_id' => $video->getKey(),
            'target_url' => 'https://brand.example',
            'status' => 'active',
        ])
        ->assertSessionHasErrors('media_id');
});

function advertisingTestManager(): User
{
    return grantAdminPermissions(
        User::factory()->create(),
        AdminPermission::AdvertisingView,
        AdminPermission::AdvertisingCreate,
        AdminPermission::AdvertisingEdit,
        AdminPermission::AdvertisingDelete,
    );
}

it('serves a separate phone picture for an image banner and ignores it for other types', function (): void {
    $user = advertisingTestManager();
    $desktop = Media::factory()->create(['media_type' => MediaType::Image]);
    $phone = Media::factory()->create(['media_type' => MediaType::Image, 'width' => 640, 'height' => 200]);

    $this->actingAs($user)
        ->post(route('admin.advertisements.store'), [
            'title' => 'Banner with phone picture',
            'ad_type' => AdType::ImageBanner->value,
            'media_id' => $desktop->getKey(),
            'mobile_media_id' => $phone->getKey(),
            'target_url' => 'https://sponsor.example/',
            'status' => 'active',
        ])
        ->assertRedirect();

    $banner = Advertisement::query()->where('title', 'Banner with phone picture')->firstOrFail();
    expect($banner->mobile_media_id)->toBe($phone->getKey());

    AdPlacement::query()->create([
        'advertisement_id' => $banner->getKey(),
        'placement_key' => 'home_top',
        'page_type' => 'home',
        'is_active' => true,
    ]);

    $resolved = app(AdResolver::class)->for('home');
    expect($resolved['home_top'][0]['mobile_image_url'])->toBe($phone->url)
        ->and($resolved['home_top'][0]['mobile_width'])->toBe(640)
        ->and($resolved['home_top'][0]['mobile_height'])->toBe(200);

    $this->actingAs($user)
        ->post(route('admin.advertisements.store'), [
            'title' => 'HTML with stray phone picture',
            'ad_type' => AdType::HtmlCode->value,
            'html_code' => '<b>Ad</b>',
            'mobile_media_id' => $phone->getKey(),
            'status' => 'active',
        ])
        ->assertRedirect();

    expect(Advertisement::query()->where('title', 'HTML with stray phone picture')->value('mobile_media_id'))->toBeNull();
});

it('rejects a phone picture that is not an active image', function (): void {
    $user = advertisingTestManager();
    $desktop = Media::factory()->create(['media_type' => MediaType::Image]);

    $this->actingAs($user)
        ->post(route('admin.advertisements.store'), [
            'title' => 'Bad phone picture',
            'ad_type' => AdType::ImageBanner->value,
            'media_id' => $desktop->getKey(),
            'mobile_media_id' => 999999,
            'target_url' => 'https://sponsor.example/',
            'status' => 'active',
        ])
        ->assertSessionHasErrors('mobile_media_id');
});
