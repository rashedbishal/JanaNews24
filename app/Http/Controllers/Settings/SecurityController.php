<?php

namespace App\Http\Controllers\Settings;

use App\Domains\Identity\Models\User;
use App\Domains\Settings\Support\SecuritySettings;
use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\PasswordUpdateRequest;
use App\Http\Requests\Settings\TwoFactorAuthenticationRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;
use Laravel\Fortify\Features;
use Laravel\Fortify\Fortify;

class SecurityController extends Controller
{
    /**
     * Show the user's security settings page.
     */
    public function edit(TwoFactorAuthenticationRequest $request): Response
    {
        $request->ensureStateIsValid();
        $user = $request->user();

        abort_unless($user instanceof User, 403);

        $canManageTwoFactor = Features::enabled(Features::twoFactorAuthentication());
        $staffLoginMode = SecuritySettings::staffLoginMode();
        $canManageTwoFactor = $canManageTwoFactor && $staffLoginMode !== 'off';
        $props = [
            'passwordRules' => Password::defaults()->toPasswordRulesString(),
            'canManageTwoFactor' => $canManageTwoFactor,
            'staffLoginMode' => $staffLoginMode,
        ];

        if ($canManageTwoFactor) {
            $twoFactorEnabled = $user->hasEnabledTwoFactorAuthentication();
            $pendingTwoFactorSetup = $user->two_factor_secret !== null
                && $user->two_factor_confirmed_at === null;

            $props += [
                'twoFactorEnabled' => $twoFactorEnabled,
                'requiresConfirmation' => Features::optionEnabled(
                    Features::twoFactorAuthentication(),
                    'confirm',
                ),
                'twoFactorQrCode' => $pendingTwoFactorSetup
                    ? base64_encode($user->twoFactorQrCodeSvg())
                    : null,
                'twoFactorSecretKey' => $pendingTwoFactorSetup
                    ? Fortify::currentEncrypter()->decrypt($user->two_factor_secret)
                    : null,
                'recoveryCodes' => $twoFactorEnabled ? $user->recoveryCodes() : [],
            ];
        }

        return Inertia::render('admin/settings/security', $props);
    }

    /**
     * Update the user's password.
     */
    public function update(PasswordUpdateRequest $request): RedirectResponse
    {
        $request->user()->update([
            'password' => $request->password,
        ]);

        return to_route('admin.settings.security.edit')
            ->with('success', 'পাসওয়ার্ড হালনাগাদ হয়েছে।');
    }
}
