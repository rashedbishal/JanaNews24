<?php

namespace App\Http\Controllers\Settings;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Identity\Models\User;
use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\PasswordUpdateRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;

class PasswordController extends Controller
{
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

        return redirect()
            ->route('admin.personal-settings.index')
            ->with('success', __('admin.flash.password_updated'));
    }
}
