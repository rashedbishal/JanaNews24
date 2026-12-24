<?php

namespace App\Http\Controllers\Settings;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Identity\Models\User;
use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\ProfileUpdateRequest;
use App\Support\PasswordPolicy;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    /**
     * Show the user's profile settings page.
     */
    public function edit(Request $request): Response
    {
        $user = $request->user();

        abort_unless($user instanceof User, 403);

        return Inertia::render('admin/personal-settings/index', [
            'profile' => [
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'designation' => $user->designation,
                'bio' => $user->bio,
                'email_verified_at' => $user->email_verified_at?->toISOString(),
            ],
            'mustVerifyEmail' => $user->email !== null,
            'passwordRules' => PasswordPolicy::describe(),
            'status' => $request->session()->get('status'),
        ]);
    }

    /**
     * Update the user's profile information.
     */
    public function update(
        ProfileUpdateRequest $request,
        AuditLogger $auditLogger,
    ): RedirectResponse {
        $user = $request->user();
        abort_unless($user instanceof User, 403);
        $oldValues = [
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'designation' => $user->designation,
            'bio' => $user->bio,
        ];

        DB::transaction(function () use ($request, $user, $oldValues, $auditLogger): void {
            $user->fill($request->validated());

            if ($user->isDirty('email')) {
                $user->email_verified_at = null;
            }

            $user->save();
            $auditLogger->log('profile.updated', $user, $oldValues, [
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'designation' => $user->designation,
                'bio' => $user->bio,
            ]);
        });

        return redirect()
            ->route('admin.personal-settings.index')
            ->with('success', __('admin.flash.profile_updated'));
    }
}
