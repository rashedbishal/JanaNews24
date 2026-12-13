<?php

namespace App\Domains\Identity\Http\Controllers\Admin;

use App\Domains\Identity\Http\Requests\Admin\UpdateAdminLocaleRequest;
use App\Domains\Identity\Models\User;
use Illuminate\Http\RedirectResponse;

class LocaleController
{
    public function __invoke(UpdateAdminLocaleRequest $request): RedirectResponse
    {
        $locale = $request->validated('locale');
        $user = $request->user('web');

        if ($user instanceof User) {
            $user->forceFill(['ui_locale' => $locale])->save();
        }

        app()->setLocale($locale);

        return back()
            ->with('success', __('admin.locale.updated'))
            ->withCookie(cookie(
                'admin_locale',
                $locale,
                525600,
                '/',
                null,
                $request->isSecure(),
                true,
                false,
                'lax',
            ));
    }
}
