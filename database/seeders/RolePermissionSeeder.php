<?php

namespace Database\Seeders;

use App\Domains\Identity\Models\Permission;
use App\Domains\Identity\Models\Role;
use App\Domains\Identity\Services\PermissionResolver;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class RolePermissionSeeder extends Seeder
{
    /**
     * @var list<string>
     */
    private const ARTICLE_EDITOR_PERMISSIONS = [
        'articles.create',
        'articles.edit_own',
        'articles.edit_any',
        'articles.submit',
        'articles.claim',
        'articles.review',
        'articles.approve',
        'articles.publish',
        'articles.edit_published',
        'articles.classify_override',
        'articles.reassign',
        'articles.archive',
        'articles.correct',
    ];

    /**
     * @var array<string, list<string>>
     */
    private const ROLE_PERMISSIONS = [
        'super_admin' => [
            'users.manage',
            'roles.manage',
            'settings.manage',
            'audit_logs.view',
            'analytics.view',
        ],
        'admin' => [
            'users.manage',
            'settings.manage',
            'audit_logs.view',
            'analytics.view',
        ],
        'news_editor' => [
            'articles.create',
            'articles.edit_own',
            'articles.edit_any',
            'articles.submit',
            'articles.claim',
            'articles.review',
            'articles.approve',
            'articles.publish',
            'articles.edit_published',
            'articles.archive',
            'articles.correct',
            'media.upload',
            'tags.manage',
            'homepage.manage',
            'breaking_news.manage',
            'comments.moderate',
            'analytics.view',
        ],
        'sub_editor' => [
            'articles.create',
            'articles.edit_own',
            'articles.edit_any',
            'articles.submit',
            'articles.claim',
            'articles.review',
            'media.upload',
            'tags.manage',
            'comments.moderate',
        ],
        'reporter' => [
            'articles.create',
            'articles.edit_own',
            'articles.submit',
            'media.upload',
            'media.manage_own',
        ],
        'photographer' => [
            'media.upload',
            'media.manage_own',
            'galleries.manage',
        ],
        'video_editor' => [
            'media.upload',
            'media.manage_own',
            'videos.manage',
        ],
        'ad_manager' => [
            'advertisements.manage',
            'analytics.view',
        ],
    ];

    public function run(): void
    {
        $rolePermissions = self::ROLE_PERMISSIONS;
        $rolePermissions['super_admin'] = Permission::NAMES;
        $rolePermissions['editor_in_chief'] = [
            ...self::ARTICLE_EDITOR_PERMISSIONS,
            'media.upload',
            'media.delete',
            'categories.manage',
            'tags.manage',
            'contributors.manage',
            'homepage.manage',
            'breaking_news.manage',
            'comments.moderate',
            'analytics.view',
            'audit_logs.view',
        ];
        $rolePermissions['managing_editor'] = $rolePermissions['editor_in_chief'];

        DB::transaction(function () use ($rolePermissions): void {
            $requiredPermissions = array_values(array_unique(array_merge(...array_values($rolePermissions))));
            $permissionIds = Permission::query()
                ->whereIn('name', $requiredPermissions)
                ->pluck('id', 'name')
                ->all();
            $missingPermissions = array_diff($requiredPermissions, array_keys($permissionIds));

            if ($missingPermissions !== []) {
                throw new RuntimeException('Cannot seed role permissions; missing permissions: '.implode(', ', $missingPermissions));
            }

            foreach ($rolePermissions as $roleName => $permissionNames) {
                $role = Role::query()->where('name', $roleName)->firstOrFail();
                $role->permissions()->sync(array_map(
                    static fn (string $permissionName): int => (int) $permissionIds[$permissionName],
                    $permissionNames,
                ));
                app(PermissionResolver::class)->forgetForRole($role);
            }
        });
    }
}
