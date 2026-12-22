<?php

use App\Domains\Engagement\Enums\CommentStatus;
use App\Domains\Engagement\Models\Comment;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Enums\StaffRole;
use App\Domains\Identity\Models\User;
use App\Domains\Notifications\Actions\NotifyCommentModerators;

it('notifies only active staff with comment moderation permission', function (): void {
    $moderator = grantAdminPermissions(
        User::factory()->create(),
        AdminPermission::CommentsModerate,
    );
    $neighbor = grantAdminPermissions(
        User::factory()->create(),
        AdminPermission::CommentsView,
    );
    $none = User::factory()->create();
    $inactive = grantAdminPermissions(
        User::factory()->create(['is_active' => false]),
        AdminPermission::CommentsModerate,
    );
    $deleted = grantAdminPermissions(
        User::factory()->create(),
        AdminPermission::CommentsModerate,
    );
    $deleted->delete();
    $superAdmin = User::factory()->create(['role' => StaffRole::SuperAdmin]);

    Comment::factory()->create([
        'status' => CommentStatus::Pending,
        'created_at' => now()->subMinute(),
    ]);

    expect(app(NotifyCommentModerators::class)->handle())->toBe(1)
        ->and($moderator->notifications()->count())->toBe(1)
        ->and($superAdmin->notifications()->count())->toBe(1)
        ->and($neighbor->notifications()->count())->toBe(0)
        ->and($none->notifications()->count())->toBe(0)
        ->and($inactive->notifications()->count())->toBe(0)
        ->and($deleted->notifications()->count())->toBe(0);
});
