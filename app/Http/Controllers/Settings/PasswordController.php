<?php

namespace App\Http\Controllers\Settings;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Identity\Models\User;
use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\PasswordUpdateRequest;
use App\Support\PasswordPolicy;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class PasswordController extends Controller
{
    /**
     * Show the user's password settings page.
     */
    public function edit(): Response
    {
        return Inertia::render('admin/settings/password', [
            'passwordRules' => PasswordPolicy::describe(),
        ]);
    }

    /**
     * Update the user's password.
     */
    public function update(
        PasswordUpdateRequest $request,
        AuditLogger $auditLogger,
    ): RedirectResponse {
        $user = $request->user();
        abort_unless($user instanceof User, 403);

        DB::transaction(function () use ($request, $user, $auditLogger): void {
            $user->update([
                'password' => $request->password,
            ]);
            $auditLogger->log('profile.password_changed', $user, null, [
                'changed_at' => now()->toIso8601String(),
            ]);
        });

        return to_route('admin.settings.password.edit')
            ->with('success', __('admin.flash.password_updated'));
    }
}
