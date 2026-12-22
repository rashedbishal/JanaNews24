<?php

use App\Domains\Advertising\Enums\AdType;
use App\Domains\Advertising\Models\AdCampaign;
use App\Domains\Advertising\Models\AdNetwork;
use App\Domains\Advertising\Models\AdPlacement;
use App\Domains\Advertising\Models\Advertisement;
use App\Domains\Audit\Models\AuditLog;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Models\User;
use Illuminate\Support\Facades\DB;

function auditEngagementStaff(): User
{
    return grantAdminPermissions(
        User::factory()->create(),
        AdminPermission::CommentsView,
        AdminPermission::CommentsModerate,
        AdminPermission::NewsletterView,
        AdminPermission::NewsletterExport,
        AdminPermission::AdvertisingView,
        AdminPermission::AdvertisingCreate,
        AdminPermission::AdvertisingEdit,
        AdminPermission::AdvertisingDelete,
    );
}

it('reports the enforced comment body limit in validation messages', function (): void {
    $article = Article::factory()->create([
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);

    $this->post(route('public.comments.store', ['id' => $article->getKey()]), [
        'name' => 'Audit reader',
        'email' => 'audit@example.test',
        'body' => str_repeat('x', 1501),
        'website' => '',
    ])
        ->assertSessionHasErrors('body');

    expect(session('errors')->first('body'))->toContain('1500')
        ->and(session('errors')->first('body'))->not->toContain('5000');
});

it('nulls campaign and network references when deleting entities in use', function (): void {
    $staff = auditEngagementStaff();
    $campaign = AdCampaign::query()->create([
        'name' => 'Audit campaign',
        'advertiser_name' => 'Audit advertiser',
        'status' => 'active',
    ]);
    $network = AdNetwork::query()->create([
        'name' => 'Audit network',
        'provider' => 'google_adsense',
        'publisher_id' => 'pub-123',
        'is_active' => true,
    ]);
    $ad = Advertisement::query()->create([
        'campaign_id' => $campaign->getKey(),
        'ad_network_id' => $network->getKey(),
        'title' => 'Audit ad',
        'ad_type' => AdType::NetworkUnit,
        'network_slot_code' => 'slot-123',
        'status' => 'active',
    ]);
    AdPlacement::query()->create([
        'advertisement_id' => $ad->getKey(),
        'placement_key' => 'home_top',
        'page_type' => 'home',
        'is_active' => true,
    ]);

    $this->actingAs($staff)
        ->delete(route('admin.ad-campaigns.destroy', $campaign))
        ->assertRedirect();
    $this->actingAs($staff)
        ->delete(route('admin.ad-networks.destroy', $network))
        ->assertRedirect();

    expect($ad->fresh()->campaign_id)->toBeNull()
        ->and($ad->fresh()->ad_network_id)->toBeNull()
        ->and(AdPlacement::query()->where('advertisement_id', $ad->getKey())->exists())->toBeTrue();
});

it('stores a public HTML ad in an empty-sandbox iframe', function (): void {
    $source = file_get_contents(
        base_path('resources/js/components/public/ad-slot.tsx'),
    );

    expect($source)->toContain('sandbox=""')
        ->and($source)->toContain('referrerPolicy="no-referrer"');
});

it('preserves audit-log append-only behavior', function (): void {
    $log = DB::table('audit_logs')->insertGetId([
        'user_id' => null,
        'action' => 'audit.append_only',
        'entity_type' => 'system',
        'entity_id' => null,
        'old_values' => null,
        'new_values' => json_encode(['ready' => true]),
        'ip_address' => null,
        'user_agent' => null,
        'created_at' => now(),
    ]);

    expect(fn (): bool => AuditLog::query()
        ->findOrFail($log)
        ->forceFill(['action' => 'audit.changed'])
        ->save())->toThrow(LogicException::class);
});
