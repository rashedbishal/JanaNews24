<?php

namespace App\Domains\NoticeStrip\Policies;

use App\Domains\Identity\Models\User;
use App\Domains\NoticeStrip\Models\NoticeStrip;

class NoticeStripPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermission('notice_strips.manage');
    }

    public function create(User $user): bool
    {
        return $user->hasPermission('notice_strips.manage');
    }

    public function update(User $user, NoticeStrip $noticeStrip): bool
    {
        return $user->hasPermission('notice_strips.manage');
    }

    public function delete(User $user, NoticeStrip $noticeStrip): bool
    {
        return $user->hasPermission('notice_strips.manage');
    }
}
