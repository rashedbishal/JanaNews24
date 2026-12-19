<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * @return array<string, list<string>>
     */
    private function permissionMap(): array
    {
        return [
            'categories.manage' => [
                'categories.view',
                'categories.create',
                'categories.edit',
                'categories.delete',
                'categories.reorder',
            ],
            'tags.manage' => [
                'tags.view',
                'tags.create',
                'tags.edit',
                'tags.delete',
            ],
            'contributors.manage' => [
                'contributors.view',
                'contributors.create',
                'contributors.edit',
                'contributors.delete',
            ],
            'galleries.manage' => [
                'galleries.view',
                'galleries.create',
                'galleries.edit',
                'galleries.delete',
                'galleries.publish',
                'galleries.archive',
                'galleries.items.add',
                'galleries.items.edit',
                'galleries.items.remove',
                'galleries.items.reorder',
            ],
            'videos.manage' => [
                'videos.view',
                'videos.create',
                'videos.edit',
                'videos.delete',
            ],
            'homepage.manage' => [
                'homepage.view',
                'homepage.sections.create',
                'homepage.sections.edit',
                'homepage.sections.reorder',
                'homepage.items.add',
                'homepage.items.edit',
                'homepage.items.reorder',
            ],
            'breaking_news.manage' => [
                'breaking_news.view',
                'breaking_news.create',
                'breaking_news.edit',
                'breaking_news.delete',
                'breaking_news.reorder',
            ],
            'notice_strips.manage' => [
                'notice_strips.view',
                'notice_strips.create',
                'notice_strips.edit',
                'notice_strips.delete',
                'notice_strips.toggle',
                'notice_strips.reorder',
            ],
            'comments.moderate' => [
                'comments.view',
                'comments.moderate',
            ],
            'advertising.manage' => [
                'advertising.view',
                'advertising.create',
                'advertising.edit',
                'advertising.delete',
            ],
            'newsletter.view' => [
                'newsletter.view',
                'newsletter.export',
            ],
            'settings.manage' => [
                'settings.view',
                'settings.edit',
            ],
        ];
    }

    public function up(): void
    {
        if (! Schema::hasTable('user_permissions')) {
            return;
        }

        DB::transaction(function (): void {
            foreach ($this->permissionMap() as $legacy => $permissions) {
                $grants = DB::table('user_permissions')
                    ->where('permission', $legacy)
                    ->get(['user_id', 'created_at']);

                if ($grants->isEmpty()) {
                    continue;
                }

                $rows = [];

                foreach ($grants as $grant) {
                    foreach ($permissions as $permission) {
                        if ($permission === $legacy) {
                            continue;
                        }

                        $rows[] = [
                            'user_id' => $grant->user_id,
                            'permission' => $permission,
                            'created_at' => $grant->created_at,
                        ];
                    }
                }

                if ($rows !== []) {
                    DB::table('user_permissions')->insertOrIgnore($rows);
                }

                if (! in_array($legacy, $permissions, true)) {
                    DB::table('user_permissions')->where('permission', $legacy)->delete();
                }
            }
        });
    }

    public function down(): void
    {
        if (! Schema::hasTable('user_permissions')) {
            return;
        }

        DB::transaction(function (): void {
            foreach ($this->permissionMap() as $legacy => $permissions) {
                $userIds = DB::table('user_permissions')
                    ->whereIn('permission', $permissions)
                    ->distinct()
                    ->pluck('user_id');

                if ($userIds->isNotEmpty()) {
                    $createdAt = now();
                    DB::table('user_permissions')->insertOrIgnore(
                        $userIds->map(static fn (int $userId): array => [
                            'user_id' => $userId,
                            'permission' => $legacy,
                            'created_at' => $createdAt,
                        ])->all(),
                    );
                }

                $permissionsToRemove = array_values(array_filter(
                    $permissions,
                    static fn (string $permission): bool => $permission !== $legacy,
                ));

                if ($permissionsToRemove !== []) {
                    DB::table('user_permissions')->whereIn('permission', $permissionsToRemove)->delete();
                }
            }
        });
    }
};
