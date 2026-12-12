<?php

namespace App\Domains\Settings\Http\Controllers\Public\Seo;

use App\Domains\Settings\Models\SiteSetting;
use Illuminate\Http\Response;

class RobotsController
{
    public function __invoke(): Response
    {
        $configuredRules = SiteSetting::query()
            ->where('setting_key', 'robots.rules')
            ->first()
            ?->setting_value;
        $rules = is_array($configuredRules) ? $configuredRules : ['User-agent: *', 'Allow: /'];
        $lines = [];

        foreach ($rules as $rule) {
            if (! is_string($rule)) {
                continue;
            }

            $rule = trim($rule);

            if ($rule === '' || preg_match('/[\x00-\x1F\x7F]/u', $rule) === 1) {
                continue;
            }

            if (! str_starts_with(strtolower($rule), 'sitemap:')) {
                $lines[] = $rule;
            }
        }

        $lines[] = 'Disallow: /admin';
        $lines[] = 'Disallow: /account';
        $lines[] = 'Disallow: /search';
        $lines[] = 'Sitemap: '.route('public.sitemap.index');

        return response(implode("\n", array_unique($lines))."\n", 200, [
            'Content-Type' => 'text/plain; charset=UTF-8',
        ]);
    }
}
