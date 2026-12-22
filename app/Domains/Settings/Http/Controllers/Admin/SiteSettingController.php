<?php

namespace App\Domains\Settings\Http\Controllers\Admin;

use App\Domains\Identity\Enums\StaffRole;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Models\Media;
use App\Domains\Media\Services\MediaUploadResource;
use App\Domains\Media\Services\UploadServerDiagnostics;
use App\Domains\Settings\Actions\UpdateSiteSettings;
use App\Domains\Settings\Http\Requests\Admin\UpdateSiteSettingsRequest;
use App\Domains\Settings\Models\SiteSetting;
use App\Domains\Settings\Services\LoginBackgroundResolver;
use App\Domains\Settings\Support\SiteSettingValues;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SiteSettingController
{
    public function index(
        Request $request,
        UploadServerDiagnostics $diagnostics,
        MediaUploadResource $mediaResource,
        LoginBackgroundResolver $loginBackgroundResolver,
    ): Response {
        $user = $request->user('web');

        abort_unless($user instanceof User, 403);

        $settings = SiteSetting::query()
            ->get(['setting_key', 'setting_value'])
            ->mapWithKeys(static fn (SiteSetting $setting): array => [
                $setting->setting_key => $setting->setting_value,
            ])
            ->all();

        $appearance = [
            'login_background_media_id' => SiteSettingValues::normalize(
                'appearance.login_background_media_id',
                $settings['appearance.login_background_media_id'] ?? null,
            ),
            'login_background_focal_x' => SiteSettingValues::normalize(
                'appearance.login_background_focal_x',
                $settings['appearance.login_background_focal_x'] ?? null,
            ),
            'login_background_focal_y' => SiteSettingValues::normalize(
                'appearance.login_background_focal_y',
                $settings['appearance.login_background_focal_y'] ?? null,
            ),
            'login_background_zoom' => SiteSettingValues::normalize(
                'appearance.login_background_zoom',
                $settings['appearance.login_background_zoom'] ?? null,
            ),
        ];
        $selectedBackgroundMedia = is_int($appearance['login_background_media_id'])
            ? Media::query()
                ->whereKey($appearance['login_background_media_id'])
                ->where('media_type', MediaType::Image->value)
                ->first()
            : null;

        return Inertia::render('admin/settings/index', [
            'canEdit' => $user->hasPermission('settings.edit'),
            'canUpload' => $user->hasPermission('media.upload'),
            'canBackup' => $user->role === StaffRole::SuperAdmin,
            'serverUploadLimits' => $diagnostics->inspect(),
            'settings' => [
                'site' => [
                    'name' => $this->stringValue($settings['site.name'] ?? null, (string) config('app.name')),
                    'tagline' => $this->stringValue($settings['site.tagline'] ?? null),
                    'logo_media_id' => is_numeric($settings['site.logo_media_id'] ?? null)
                        ? (int) $settings['site.logo_media_id']
                        : null,
                ],
                'appearance' => $appearance,
                'contact' => $this->arrayValue($settings['contact'] ?? null, [
                    'address' => '',
                    'phone' => '',
                    'email' => '',
                ]),
                'social' => $this->arrayValue($settings['social'] ?? null, [
                    'facebook' => '',
                    'youtube' => '',
                    'x' => '',
                ]),
                'seo' => [
                    'default_meta_description' => $this->stringValue($settings['seo.default_meta_description'] ?? null),
                    'robots_rules' => implode("\n", array_filter(
                        $this->stringList($settings['robots.rules'] ?? null),
                        static fn (string $rule): bool => ! str_starts_with(strtolower($rule), 'sitemap:'),
                    )),
                ],
                'uploads' => [
                    'max_image_mb' => $settings['uploads.max_image_mb'] ?? 10,
                    'max_video_mb' => $settings['uploads.max_video_mb'] ?? 200,
                ],
                'comments' => [
                    'enabled' => filter_var($settings['comments.enabled'] ?? true, FILTER_VALIDATE_BOOLEAN),
                ],
                'display' => [
                    'numerals' => $this->stringValue($settings['display.numerals'] ?? null, 'bn'),
                    'secondary_calendar' => filter_var(
                        $settings['display.secondary_calendar'] ?? false,
                        FILTER_VALIDATE_BOOLEAN,
                    ),
                ],
                'pages' => [
                    'about' => $this->pageValue($settings['pages.about'] ?? null),
                    'contact' => $this->pageValue($settings['pages.contact'] ?? null),
                    'editorial_policy' => $this->pageValue($settings['pages.editorial_policy'] ?? null),
                    'privacy_policy' => $this->pageValue($settings['pages.privacy_policy'] ?? null),
                ],
            ],
            'loginBackground' => $loginBackgroundResolver->resolve(),
            'loginBackgroundMedia' => $selectedBackgroundMedia instanceof Media
                ? $mediaResource->picker($selectedBackgroundMedia)
                : null,
        ]);
    }

    public function update(
        UpdateSiteSettingsRequest $request,
        UpdateSiteSettings $updateSiteSettings,
    ): RedirectResponse {
        $user = $request->user();
        abort_unless($user instanceof User, 403);

        $validated = $request->validated();
        $changed = $updateSiteSettings->handle(
            (string) $validated['group'],
            $validated['settings'],
            $user,
        );

        return to_route('admin.settings.index')
            ->with('success', $changed ? __('admin.settings.updated') : __('admin.settings.unchanged'));
    }

    /**
     * @return array{title: string, body: array<string, mixed>}
     */
    private function pageValue(mixed $value): array
    {
        $page = is_array($value) ? $value : [];
        $body = $page['body'] ?? null;

        if (is_string($body)) {
            $paragraphs = trim($body) === '' ? [] : (preg_split('/\R/u', $body) ?: []);
            $body = [
                'type' => 'doc',
                'content' => array_map(static fn (string $text): array => [
                    'type' => 'paragraph',
                    'content' => $text === '' ? [] : [['type' => 'text', 'text' => $text]],
                ], $paragraphs),
            ];
        }

        if (! is_array($body) || ($body['type'] ?? null) !== 'doc') {
            $body = ['type' => 'doc', 'content' => [['type' => 'paragraph']]];
        }

        return [
            'title' => $this->stringValue($page['title'] ?? null),
            'body' => $body,
        ];
    }

    /**
     * @param  array<string, string>  $defaults
     * @return array<string, string>
     */
    private function arrayValue(mixed $value, array $defaults): array
    {
        $values = is_array($value) ? $value : [];
        $result = [];

        foreach (array_keys($defaults) as $key) {
            $result[$key] = $this->stringValue($values[$key] ?? null);
        }

        return $result;
    }

    /**
     * @return list<string>
     */
    private function stringList(mixed $value): array
    {
        if (! is_array($value)) {
            return [];
        }

        return array_values(array_filter($value, 'is_string'));
    }

    private function stringValue(mixed $value, string $default = ''): string
    {
        return is_string($value) ? $value : $default;
    }
}
