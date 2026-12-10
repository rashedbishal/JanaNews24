<?php

namespace Database\Seeders;

use App\Domains\Identity\Models\Permission;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class PermissionSeeder extends Seeder
{
    /**
     * @var list<string>
     */
    private const PERMISSIONS = [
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
        'media.upload',
        'media.manage_own',
        'media.delete',
        'videos.manage',
        'galleries.manage',
        'categories.manage',
        'tags.manage',
        'contributors.manage',
        'homepage.manage',
        'breaking_news.manage',
        'comments.moderate',
        'advertisements.manage',
        'analytics.view',
        'users.manage',
        'roles.manage',
        'audit_logs.view',
        'settings.manage',
    ];

    public function run(): void
    {
        DB::transaction(function (): void {
            foreach (self::PERMISSIONS as $name) {
                [$module, $action] = explode('.', $name, 2);

                Permission::query()->updateOrCreate(
                    ['name' => $name],
                    ['module' => $module, 'action' => $action],
                );
            }

            Permission::query()->whereNotIn('name', self::PERMISSIONS)->delete();
        });
    }
}
