<?php

namespace App\Domains\Settings\Services;

use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Models\Media;
use App\Domains\Settings\Models\SiteSetting;
use App\Domains\Settings\Support\SiteSettingValues;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;

class LoginBackgroundResolver
{
    public const CACHE_KEY = 'settings:login-background';

    /**
     * @return array{
     *     url: string,
     *     srcset: string|null,
     *     width: int|null,
     *     height: int|null,
     *     focalX: int|float,
     *     focalY: int|float,
     *     zoom: int|float,
     *     isDefault: bool
     * }
     */
    public function resolve(): array
    {
        return Cache::remember(self::CACHE_KEY, now()->addMinutes(5), function (): array {
            $settings = SiteSetting::query()
                ->whereIn('setting_key', [
                    'appearance.login_background_media_id',
                    'appearance.login_background_focal_x',
                    'appearance.login_background_focal_y',
                    'appearance.login_background_zoom',
                ])
                ->get(['setting_key', 'setting_value'])
                ->mapWithKeys(static fn (SiteSetting $setting): array => [
                    $setting->setting_key => $setting->setting_value,
                ])
                ->all();

            $focalX = SiteSettingValues::normalize(
                'appearance.login_background_focal_x',
                $settings['appearance.login_background_focal_x'] ?? null,
            );
            $focalY = SiteSettingValues::normalize(
                'appearance.login_background_focal_y',
                $settings['appearance.login_background_focal_y'] ?? null,
            );
            $zoom = SiteSettingValues::normalize(
                'appearance.login_background_zoom',
                $settings['appearance.login_background_zoom'] ?? null,
            );
            $mediaId = SiteSettingValues::normalize(
                'appearance.login_background_media_id',
                $settings['appearance.login_background_media_id'] ?? null,
            );

            if (is_int($mediaId)) {
                $media = Media::query()
                    ->whereKey($mediaId)
                    ->where('media_type', MediaType::Image->value)
                    ->first();

                if ($media instanceof Media
                    && Storage::disk($media->disk)->exists($media->storage_path)) {
                    $variantUrls = $media->variantUrls();
                    $variants = is_array($media->variants) ? $media->variants : [];
                    $availableVariantUrls = [];

                    foreach ($variants as $width => $path) {
                        if (! ctype_digit($width)
                            || ! isset($variantUrls[$width])
                            || ! Storage::disk($media->disk)->exists($path)) {
                            continue;
                        }

                        $availableVariantUrls[(int) $width] = $variantUrls[$width];
                    }

                    ksort($availableVariantUrls);
                    $srcset = [];

                    foreach ($availableVariantUrls as $width => $url) {
                        $srcset[] = $url.' '.$width.'w';
                    }

                    return [
                        'url' => $availableVariantUrls[1600] ?? $media->url,
                        'srcset' => $srcset === [] ? null : implode(', ', $srcset),
                        'width' => $media->width,
                        'height' => $media->height,
                        'focalX' => $focalX,
                        'focalY' => $focalY,
                        'zoom' => $zoom,
                        'isDefault' => false,
                    ];
                }
            }

            return $this->bundledDefault($focalX, $focalY, $zoom);
        });
    }

    public static function forgetCache(): void
    {
        Cache::forget(self::CACHE_KEY);
    }

    /**
     * @return array{
     *     url: string,
     *     srcset: null,
     *     width: int,
     *     height: int,
     *     focalX: int|float,
     *     focalY: int|float,
     *     zoom: int|float,
     *     isDefault: true
     * }
     */
    private function bundledDefault(int|float $focalX, int|float $focalY, int|float $zoom): array
    {
        return [
            'url' => asset('/Gemini_Generated_Image_d0da5d43ba130c6e%20copy.jpg.jpeg'),
            'srcset' => null,
            'width' => 1344,
            'height' => 756,
            'focalX' => $focalX,
            'focalY' => $focalY,
            'zoom' => $zoom,
            'isDefault' => true,
        ];
    }
}
