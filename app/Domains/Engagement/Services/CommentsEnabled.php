<?php

namespace App\Domains\Engagement\Services;

use App\Domains\Settings\Models\SiteSetting;

class CommentsEnabled
{
    public function isEnabled(): bool
    {
        $value = SiteSetting::query()
            ->where('setting_key', 'comments.enabled')
            ->first()
            ?->setting_value;

        return $value === null ? true : filter_var($value, FILTER_VALIDATE_BOOLEAN);
    }
}
