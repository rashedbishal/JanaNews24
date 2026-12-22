<?php

namespace App\Domains\Advertising\Http\Controllers\Admin;

use App\Domains\Advertising\Actions\ManageAdvertising;
use App\Domains\Advertising\Enums\AdType;
use App\Domains\Advertising\Models\AdCampaign;
use App\Domains\Advertising\Models\AdNetwork;
use App\Domains\Advertising\Models\AdPlacement;
use App\Domains\Advertising\Models\Advertisement;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Models\Media;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Exists;
use Illuminate\Validation\Rules\Unique;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class AdvertisingController
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user instanceof User, 403);

        return Inertia::render('admin/advertising/index', [
            'canCreate' => $user->hasPermission(AdminPermission::AdvertisingCreate),
            'canEdit' => $user->hasPermission(AdminPermission::AdvertisingEdit),
            'canDelete' => $user->hasPermission(AdminPermission::AdvertisingDelete),
            'campaigns' => AdCampaign::query()
                ->withCount('advertisements')
                ->latest('id')
                ->get()
                ->map(static fn (AdCampaign $campaign): array => [
                    'id' => (int) $campaign->getKey(),
                    'name' => $campaign->name,
                    'advertiser_name' => $campaign->advertiser_name,
                    'start_at' => $campaign->start_at?->setTimezone('Asia/Dhaka')->format('Y-m-d\TH:i'),
                    'end_at' => $campaign->end_at?->setTimezone('Asia/Dhaka')->format('Y-m-d\TH:i'),
                    'status' => $campaign->status,
                    'budget_bdt' => $campaign->budget_bdt,
                    'advertisements_count' => $campaign->advertisements_count,
                ]),
            'advertisements' => Advertisement::query()
                ->with(['campaign:id,name', 'network:id,name,provider', 'media:id,original_name,media_type', 'mobileMedia:id,original_name'])
                ->withCount('placements')
                ->latest('id')
                ->paginate(20)
                ->through(static fn (Advertisement $advertisement): array => [
                    'id' => (int) $advertisement->getKey(),
                    'title' => $advertisement->title,
                    'ad_type' => $advertisement->ad_type->value,
                    'campaign_id' => $advertisement->campaign_id,
                    'campaign_name' => $advertisement->campaign?->name,
                    'network_id' => $advertisement->ad_network_id,
                    'network_name' => $advertisement->network?->name,
                    'media_id' => $advertisement->media_id,
                    'media_name' => $advertisement->media?->original_name,
                    'mobile_media_id' => $advertisement->mobile_media_id,
                    'mobile_media_name' => $advertisement->mobileMedia?->original_name,
                    'target_url' => $advertisement->target_url,
                    'html_code' => $advertisement->html_code,
                    'network_slot_code' => $advertisement->network_slot_code,
                    'status' => $advertisement->status,
                    'placements_count' => $advertisement->placements_count,
                ]),
            'placements' => AdPlacement::query()
                ->with('advertisement:id,title')
                ->latest('id')
                ->get()
                ->map(static fn (AdPlacement $placement): array => [
                    'id' => (int) $placement->getKey(),
                    'advertisement_id' => (int) $placement->advertisement_id,
                    'advertisement_title' => $placement->advertisement->title,
                    'placement_key' => $placement->placement_key,
                    'page_type' => $placement->page_type,
                    'start_at' => $placement->start_at?->setTimezone('Asia/Dhaka')->format('Y-m-d\TH:i'),
                    'end_at' => $placement->end_at?->setTimezone('Asia/Dhaka')->format('Y-m-d\TH:i'),
                    'display_order' => $placement->display_order,
                    'is_active' => $placement->is_active,
                ]),
            'networks' => AdNetwork::query()
                ->orderBy('name')
                ->get(['id', 'name', 'provider', 'publisher_id', 'is_active'])
                ->map(static fn (AdNetwork $network): array => [
                    'id' => (int) $network->getKey(),
                    'name' => $network->name,
                    'provider' => $network->provider,
                    'publisher_id' => $network->publisher_id,
                    'is_active' => $network->is_active,
                ]),
            'campaignOptions' => AdCampaign::query()->orderBy('name')->get(['id', 'name']),
            'networkOptions' => AdNetwork::query()->orderBy('name')->get(['id', 'name']),
            'advertisementOptions' => Advertisement::query()->orderBy('title')->get(['id', 'title']),
            'mediaOptions' => Media::query()
                ->where('media_type', MediaType::Image->value)
                ->orderByDesc('id')
                ->limit(100)
                ->get(['id', 'original_name']),
            'placementRegistry' => config('ads.placements'),
            'pageTypes' => config('ads.page_types'),
            'adTypes' => array_map(static fn (AdType $type): array => [
                'value' => $type->value,
                'label' => $type->label(),
            ], array_filter(AdType::cases(), static fn (AdType $type): bool => $type !== AdType::Video)),
        ]);
    }

    public function storeCampaign(Request $request, ManageAdvertising $manager): RedirectResponse
    {
        $validated = $request->validate($this->campaignRules());
        $manager->saveCampaign(null, $this->campaignData($validated), $this->userId($request));

        return back()->with('success', __('admin.flash.created', ['entity' => __('admin.entities.campaign')]));
    }

    public function updateCampaign(Request $request, AdCampaign $campaign, ManageAdvertising $manager): RedirectResponse
    {
        $validated = $request->validate($this->campaignRules());
        $manager->saveCampaign($campaign, $this->campaignData($validated), $this->userId($request));

        return back()->with('success', __('admin.flash.updated', ['entity' => __('admin.entities.campaign')]));
    }

    public function storeNetwork(Request $request, ManageAdvertising $manager): RedirectResponse
    {
        $manager->saveNetwork(null, $this->networkData($request));

        return back()->with('success', __('admin.flash.created', ['entity' => __('admin.entities.network')]));
    }

    public function updateNetwork(Request $request, AdNetwork $network, ManageAdvertising $manager): RedirectResponse
    {
        $manager->saveNetwork($network, $this->networkData($request));

        return back()->with('success', __('admin.flash.updated', ['entity' => __('admin.entities.network')]));
    }

    public function storeAdvertisement(Request $request, ManageAdvertising $manager): RedirectResponse
    {
        $manager->saveAdvertisement(null, $this->advertisementData($request));

        return back()->with('success', __('admin.flash.created', ['entity' => __('admin.entities.advertisement')]));
    }

    public function updateAdvertisement(
        Request $request,
        Advertisement $advertisement,
        ManageAdvertising $manager,
    ): RedirectResponse {
        $manager->saveAdvertisement($advertisement, $this->advertisementData($request));

        return back()->with('success', __('admin.flash.updated', ['entity' => __('admin.entities.advertisement')]));
    }

    public function storePlacement(Request $request, ManageAdvertising $manager): RedirectResponse
    {
        $manager->savePlacement(null, $this->placementData($request));

        return back()->with('success', __('admin.flash.created', ['entity' => __('admin.entities.placement')]));
    }

    public function updatePlacement(
        Request $request,
        AdPlacement $placement,
        ManageAdvertising $manager,
    ): RedirectResponse {
        $manager->savePlacement($placement, $this->placementData($request));

        return back()->with('success', __('admin.flash.updated', ['entity' => __('admin.entities.placement')]));
    }

    public function destroyCampaign(AdCampaign $campaign, ManageAdvertising $manager): RedirectResponse
    {
        $manager->delete($campaign);

        return back()->with('success', __('admin.flash.deleted', ['entity' => __('admin.entities.campaign')]));
    }

    public function destroyNetwork(AdNetwork $network, ManageAdvertising $manager): RedirectResponse
    {
        $manager->delete($network);

        return back()->with('success', __('admin.flash.deleted', ['entity' => __('admin.entities.network')]));
    }

    public function destroyAdvertisement(Advertisement $advertisement, ManageAdvertising $manager): RedirectResponse
    {
        $manager->delete($advertisement);

        return back()->with('success', __('admin.flash.deleted', ['entity' => __('admin.entities.advertisement')]));
    }

    public function destroyPlacement(AdPlacement $placement, ManageAdvertising $manager): RedirectResponse
    {
        $manager->delete($placement);

        return back()->with('success', __('admin.flash.deleted', ['entity' => __('admin.entities.placement')]));
    }

    /**
     * @return array<string, array<int, string|Exists|Unique>>
     */
    private function campaignRules(): array
    {
        return [
            'name' => ['required', 'string', 'max:150'],
            'advertiser_name' => ['required', 'string', 'max:150'],
            'start_at' => ['nullable', 'date'],
            'end_at' => ['nullable', 'date', 'after_or_equal:start_at'],
            'status' => ['required', 'string', Rule::in(['draft', 'active', 'paused', 'completed'])],
            'budget_bdt' => ['nullable', 'numeric', 'min:0', 'max:9999999999.99'],
        ];
    }

    /**
     * @param  array<string, mixed>  $validated
     * @return array<string, mixed>
     */
    private function campaignData(array $validated): array
    {
        return [
            'name' => $validated['name'],
            'advertiser_name' => $validated['advertiser_name'],
            'start_at' => $this->toUtc($validated['start_at'] ?? null),
            'end_at' => $this->toUtc($validated['end_at'] ?? null),
            'status' => $validated['status'],
            'budget_bdt' => $validated['budget_bdt'] ?? null,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function networkData(Request $request): array
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'provider' => ['required', 'string', Rule::in(['google_adsense'])],
            'publisher_id' => ['required', 'string', 'max:100', 'regex:/^pub-[0-9]{16}$/'],
            'is_active' => ['required', 'boolean'],
        ]);

        return [
            'name' => $validated['name'],
            'provider' => $validated['provider'],
            'publisher_id' => $validated['publisher_id'] ?? null,
            'config' => null,
            'is_active' => (bool) $validated['is_active'],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function advertisementData(Request $request): array
    {
        $validated = $request->validate([
            'campaign_id' => ['nullable', 'integer', 'exists:ad_campaigns,id'],
            'ad_network_id' => ['nullable', 'integer', 'exists:ad_networks,id'],
            'title' => ['required', 'string', 'max:255'],
            'ad_type' => ['required', 'string', Rule::in([
                AdType::ImageBanner->value,
                AdType::HtmlCode->value,
                AdType::NetworkUnit->value,
            ])],
            'media_id' => [
                'required_if:ad_type,image_banner',
                'nullable',
                'integer',
                Rule::exists('media', 'id')
                    ->where('media_type', MediaType::Image->value)
                    ->whereNull('deleted_at'),
            ],
            'mobile_media_id' => [
                'nullable',
                'integer',
                Rule::exists('media', 'id')
                    ->where('media_type', MediaType::Image->value)
                    ->whereNull('deleted_at'),
            ],
            'target_url' => ['required_if:ad_type,image_banner', 'nullable', 'url', 'max:500', 'regex:/^https:\\/\\//i'],
            'html_code' => ['nullable', 'string', 'max:50000'],
            'network_slot_code' => ['nullable', 'string', 'max:255', 'regex:/^[A-Za-z0-9_-]+$/'],
            'status' => ['required', 'string', Rule::in(['active', 'paused', 'draft'])],
        ]);
        $type = AdType::from($validated['ad_type']);

        if ($type === AdType::ImageBanner) {
            $media = isset($validated['media_id']) ? Media::query()->find($validated['media_id']) : null;
            if (! $media instanceof Media || $media->media_type !== MediaType::Image) {
                throw ValidationException::withMessages([
                    'media_id' => __('admin.errors.advertisement_image_invalid'),
                ]);
            }
        }
        if ($type === AdType::HtmlCode && trim((string) ($validated['html_code'] ?? '')) === '') {
            throw ValidationException::withMessages([
                'html_code' => __('admin.errors.advertisement_html_required'),
            ]);
        }
        if ($type === AdType::NetworkUnit) {
            if (! isset($validated['ad_network_id']) || ! isset($validated['network_slot_code'])) {
                throw ValidationException::withMessages([
                    'ad_network_id' => __('admin.errors.advertisement_network_required'),
                ]);
            }
            $network = AdNetwork::query()->whereKey($validated['ad_network_id'])->first();
            if (! $network instanceof AdNetwork || ! $network->is_active || $network->provider !== 'google_adsense' || ! $network->publisher_id) {
                throw ValidationException::withMessages([
                    'ad_network_id' => __('admin.errors.advertisement_network_invalid'),
                ]);
            }
        }

        return [
            'campaign_id' => $validated['campaign_id'] ?? null,
            'ad_network_id' => $type === AdType::NetworkUnit ? $validated['ad_network_id'] : null,
            'title' => $validated['title'],
            'ad_type' => $type,
            'media_id' => $type === AdType::ImageBanner ? $validated['media_id'] : null,
            'mobile_media_id' => $type === AdType::ImageBanner ? ($validated['mobile_media_id'] ?? null) : null,
            'target_url' => $type === AdType::ImageBanner ? ($validated['target_url'] ?? null) : null,
            'html_code' => $type === AdType::HtmlCode ? $validated['html_code'] : null,
            'network_slot_code' => $type === AdType::NetworkUnit ? $validated['network_slot_code'] : null,
            'status' => $validated['status'],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function placementData(Request $request): array
    {
        $validated = $request->validate([
            'advertisement_id' => ['required', 'integer', 'exists:advertisements,id'],
            'placement_key' => ['required', 'string', Rule::in(array_keys(config('ads.placements', [])))],
            'page_type' => ['required', 'string', Rule::in(array_keys(config('ads.page_types', [])))],
            'start_at' => ['nullable', 'date'],
            'end_at' => ['nullable', 'date', 'after_or_equal:start_at'],
            'display_order' => ['required', 'integer', 'min:0', 'max:10000'],
            'is_active' => ['required', 'boolean'],
        ]);

        return [
            ...$validated,
            'start_at' => $this->toUtc($validated['start_at'] ?? null),
            'end_at' => $this->toUtc($validated['end_at'] ?? null),
            'is_active' => (bool) $validated['is_active'],
        ];
    }

    private function toUtc(mixed $value): ?CarbonImmutable
    {
        return is_string($value) && $value !== ''
            ? CarbonImmutable::parse($value, 'Asia/Dhaka')->utc()
            : null;
    }

    private function userId(Request $request): int
    {
        $user = $request->user();
        abort_unless($user instanceof User, 403);

        return (int) $user->getKey();
    }
}
