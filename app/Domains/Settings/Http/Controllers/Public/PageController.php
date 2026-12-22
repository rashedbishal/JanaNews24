<?php

namespace App\Domains\Settings\Http\Controllers\Public;

use App\Domains\Settings\Models\SiteSetting;
use App\Domains\Settings\Services\PublicSiteSettings;
use Inertia\Inertia;
use Inertia\Response;

class PageController
{
    private const PAGES = [
        'about' => ['setting' => 'pages.about', 'label' => 'public.pages.about'],
        'editorial-policy' => ['setting' => 'pages.editorial_policy', 'label' => 'public.pages.editorial_policy'],
        'privacy-policy' => ['setting' => 'pages.privacy_policy', 'label' => 'public.pages.privacy_policy'],
        'contact' => ['setting' => 'pages.contact', 'label' => 'public.pages.contact'],
    ];

    public function show(string $page, PublicSiteSettings $siteSettings): Response
    {
        $pageDefinition = self::PAGES[$page] ?? null;

        if ($pageDefinition === null) {
            abort(404);
        }

        $setting = SiteSetting::query()
            ->where('setting_key', $pageDefinition['setting'])
            ->first()
            ?->setting_value;
        $setting = is_array($setting) ? $setting : [];
        $title = is_string($setting['title'] ?? null) && trim($setting['title']) !== ''
            ? $setting['title']
            : __($pageDefinition['label']);
        $body = $this->bodyValue($setting['body'] ?? null);
        $contact = SiteSetting::query()
            ->where('setting_key', 'contact')
            ->first()
            ?->setting_value;
        $contact = is_array($contact) ? $contact : [];
        $site = $siteSettings->get();
        $canonical = route('public.'.$page);
        $bodyText = $this->bodyText($body);

        return Inertia::render('public/static-page', [
            'page' => [
                'slug' => $page,
                'title' => $title,
                'body' => $body,
                'has_body' => $this->hasRenderableContent($body),
            ],
            'contact' => [
                'address' => is_string($contact['address'] ?? null) ? $contact['address'] : '',
                'phone' => is_string($contact['phone'] ?? null) ? $contact['phone'] : '',
                'email' => is_string($contact['email'] ?? null) ? $contact['email'] : '',
                'form_enabled' => is_string($contact['email'] ?? null)
                    && filter_var($contact['email'], FILTER_VALIDATE_EMAIL) !== false,
            ],
            'seo' => [
                'title' => $title,
                'site_name' => $site['name'],
                'description' => $bodyText !== ''
                    ? mb_substr($bodyText, 0, 300)
                    : $site['default_meta_description'],
                'canonical' => $canonical,
                'type' => 'website',
                'image' => $site['logo_url'],
                'json_ld' => [
                    '@context' => 'https://schema.org',
                    '@type' => 'WebPage',
                    'name' => $title,
                    'url' => $canonical,
                    'inLanguage' => 'bn-BD',
                ],
            ],
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function bodyValue(mixed $value): array
    {
        if (is_string($value)) {
            $paragraphs = trim($value) === '' ? [] : (preg_split('/\R/u', $value) ?: []);

            return [
                'type' => 'doc',
                'content' => array_map(static fn (string $text): array => [
                    'type' => 'paragraph',
                    'content' => $text === '' ? [] : [['type' => 'text', 'text' => $text]],
                ], $paragraphs),
            ];
        }

        return is_array($value) && ($value['type'] ?? null) === 'doc'
            ? $value
            : ['type' => 'doc', 'content' => [['type' => 'paragraph']]];
    }

    /**
     * @param  array<string, mixed>  $node
     */
    private function bodyText(array $node): string
    {
        $text = is_string($node['text'] ?? null) ? $node['text'] : '';

        foreach (($node['content'] ?? []) as $child) {
            if (is_array($child)) {
                $text .= $this->bodyText($child);
                $text .= in_array($child['type'] ?? null, ['paragraph', 'heading'], true) ? ' ' : '';
            }
        }

        return trim($text);
    }

    /**
     * @param  array<string, mixed>  $node
     */
    private function hasRenderableContent(array $node): bool
    {
        if (is_string($node['text'] ?? null) && trim($node['text']) !== '') {
            return true;
        }

        if (in_array($node['type'] ?? null, ['image', 'videoEmbed', 'relatedLink'], true)) {
            return true;
        }

        foreach (($node['content'] ?? []) as $child) {
            if (is_array($child) && $this->hasRenderableContent($child)) {
                return true;
            }
        }

        return false;
    }
}
