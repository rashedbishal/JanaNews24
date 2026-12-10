<?php

namespace App\Domains\Identity\Http\Controllers\Admin;

use App\Domains\Identity\Actions\ChangeUserStatus;
use App\Domains\Identity\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class UserStatusController
{
    public function activate(Request $request, User $user, ChangeUserStatus $changeUserStatus): RedirectResponse
    {
        $actor = $request->user();
        abort_unless($actor instanceof User, 403);

        $changeUserStatus->handle($actor, $user, true);

        return to_route('admin.users.index')->with('success', 'কর্মী অ্যাকাউন্ট সক্রিয় হয়েছে।');
    }

    public function deactivate(Request $request, User $user, ChangeUserStatus $changeUserStatus): RedirectResponse
    {
        $actor = $request->user();
        abort_unless($actor instanceof User, 403);

        $changeUserStatus->handle($actor, $user, false);

        return to_route('admin.users.index')->with('success', 'কর্মী অ্যাকাউন্ট নিষ্ক্রিয় হয়েছে।');
    }
}
