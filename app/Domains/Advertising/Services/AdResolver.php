<?php

namespace App\Domains\Advertising\Services;

use App\Domains\Advertising\Models\AdPlacement;
use Illuminate\Support\Facades\Cache;

class AdResolver
{
    /**
     * @return array<string, list<array{
     *     id: int,
     *     title: string,
     *     type: string,
     *     width: int,
     *     height: int,
     *     image_url: string|null,
     *     target_url: string|null,
     *     html_code: string|null,
     *     network: array{provider: string, publisher_id: string|null, slot_code: string}|null
     * }>>
     */
    public function for(string $pageType): array
    {
        abort_unless(in_array($pageType, ['home', 'article', 'listing'], true), 404);

        return Cache::remember(
            "ads:placements:v2:{$pageType}",
            now()->addMinutes(5),
            function () use ($pageType): array {
                $placements = AdPlacement::query()
                    ->where('is_active', true)
                    ->whereIn('page_type', [$pageType, 'all'])
                    ->where(static fn ($query) => $query
                        ->whereNull('start_at')
                        ->orWhere('start_at', '<=', now()))
                    ->where(static fn ($query) => $query
                        ->whereNull('end_at')
                        ->orWhere('end_at', '>=', now()))
                    ->whereHas('advertisement', static fn ($query) => $query
                        ->where('status', 'active')
                        ->where(static fn ($campaignQuery) => $campaignQuery
                            ->whereNull('campaign_id')
                            ->orWhereHas('campaign', static fn ($campaign) => $campaign
                                ->where('status', 'active')
                                ->where(static fn ($start) => $start
                                    ->whereNull('start_at')
                                    ->orWhere('start_at', '<=', now()))
                                ->where(static fn ($end) => $end
                                    ->whereNull('end_at')
                                    ->orWhere('end_at', '>=', now()))))
                        ->where(static fn ($networkQuery) => $networkQuery
                            ->whereNull('ad_network_id')
                            ->orWhereHas('network', static fn ($network) => $network->where('is_active', true))))
                    ->with([
                        'advertisement:id,ad_network_id,title,ad_type,media_id,mobile_media_id,target_url,html_code,network_slot_code',
                        'advertisement.media:id,disk,storage_path',
                        'advertisement.mobileMedia:id,disk,storage_path,width,height',
                        'advertisement.network:id,provider,publisher_id',
                    ])
                    ->orderBy('placement_key')
                    ->orderBy('display_order')
                    ->get();

                $result = [];
                $registry = config('ads.placements', []);

                foreach ($placements as $placement) {
                    $ad = $placement->advertisement;
                    $size = $registry[$placement->placement_key] ?? null;

                    if (! is_array($size)) {
                        continue;
                    }

                    $result[$placement->placement_key][] = [
                        'id' => (int) $ad->getKey(),
                        'title' => $ad->title,
                        'type' => $ad->ad_type->value,
                        'width' => (int) $size['width'],
                        'height' => (int) $size['height'],
                        'image_url' => $ad->media?->url,
                        'mobile_image_url' => $ad->mobileMedia?->url,
                        'mobile_width' => $ad->mobileMedia?->width,
                        'mobile_height' => $ad->mobileMedia?->height,
                        'target_url' => $ad->target_url,
                        'html_code' => $ad->html_code,
                        'network' => $ad->network === null ? null : [
                            'provider' => $ad->network->provider,
                            'publisher_id' => $ad->network->publisher_id,
                            'slot_code' => $ad->network_slot_code ?? '',
                        ],
                    ];
                }

                return $result;
            },
        );
    }

    public function clearCache(): void
    {
        foreach (['home', 'article', 'listing'] as $pageType) {
            Cache::forget("ads:placements:v2:{$pageType}");
        }
    }
}
