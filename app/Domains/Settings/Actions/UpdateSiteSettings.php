<?php

namespace App\Domains\Settings\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Identity\Models\User;
use App\Domains\Settings\Models\SiteSetting;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class UpdateSiteSettings
{
    /**
     * @param  array<string, mixed>  $settings
     */
    public function handle(string $group, array $settings, User $user): bool
    {
        $values = $this->valuesForGroup($group, $settings);

        return DB::transaction(function () use ($values, $user): bool {
            $oldValues = [];
            $newValues = [];

            foreach ($values as $key => $value) {
                $setting = SiteSetting::query()->where('setting_key', $key)->lockForUpdate()->first();
                $oldValue = $setting?->setting_value;

                if ($oldValue === $value) {
                    continue;
                }

                $oldValues[$key] = $oldValue;
                $newValues[$key] = $value;
                $setting ??= new SiteSetting(['setting_key' => $key]);
                $setting->fill([
                    'setting_value' => $value,
                    'updated_by' => $user->getKey(),
                ])->save();
            }

            if ($newValues === []) {
                return false;
            }

            app(AuditLogger::class)->log('settings.updated', 'site_settings', $oldValues, $newValues);
            Cache::forget('nav:main');

            return true;
        });
    }

    /**
     * @param  array<string, mixed>  $settings
     * @return array<string, mixed>
     */
    private function valuesForGroup(string $group, array $settings): array
    {
        return match ($group) {
            'site' => [
                'site.name' => $settings['site']['name'],
                'site.tagline' => $settings['site']['tagline'],
                'site.logo_media_id' => isset($settings['site']['logo_media_id'])
                    ? (int) $settings['site']['logo_media_id']
                    : null,
            ],
            'contact' => ['contact' => $settings['contact']],
            'social' => ['social' => $settings['social']],
            'seo' => [
                'seo.default_meta_description' => $settings['seo']['default_meta_description'],
                'robots.rules' => array_values(array_filter(
                    array_map('trim', preg_split('/\R/u', $settings['seo']['robots_rules']) ?: []),
                    static fn (string $rule): bool => $rule !== '',
                )),
            ],
            'uploads' => [
                'uploads.max_image_mb' => (int) $settings['uploads']['max_image_mb'],
                'uploads.max_video_mb' => (int) $settings['uploads']['max_video_mb'],
                'uploads.max_document_mb' => (int) $settings['uploads']['max_document_mb'],
            ],
            'comments' => ['comments.enabled' => (bool) $settings['comments']['enabled']],
            'display' => [
                'display.numerals' => $settings['display']['numerals'],
                'display.secondary_calendar' => (bool) $settings['display']['secondary_calendar'],
            ],
            'editorial' => [
                'editorial.material_body_threshold' => (float) $settings['editorial']['material_body_threshold'],
                'editorial.default_review_hours' => (int) $settings['editorial']['default_review_hours'],
            ],
            'pages' => [
                'pages.about' => $settings['pages']['about'],
                'pages.contact' => $settings['pages']['contact'],
                'pages.editorial_policy' => $settings['pages']['editorial_policy'],
                'pages.privacy_policy' => $settings['pages']['privacy_policy'],
            ],
            default => throw new InvalidArgumentException("Unsupported settings group [{$group}]."),
        };
    }
}
