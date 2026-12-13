<?php

namespace App\Domains\Identity\Models;

use App\Domains\Identity\Services\PermissionResolver;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Permission extends Model
{
    /**
     * @var list<string>
     */
    public const NAMES = [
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
        'notice_strips.manage',
    ];

    /**
     * @var list<string>
     */
    protected $fillable = [
        'module',
        'action',
        'name',
        'description',
    ];

    /**
     * @return BelongsToMany<Role, $this, RolePermission>
     */
    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class, 'role_permissions')
            ->using(RolePermission::class);
    }

    protected static function booted(): void
    {
        static::deleting(static function (self $permission): void {
            $resolver = app(PermissionResolver::class);

            $permission->roles()
                ->pluck('roles.id')
                ->each(fn (int $roleId) => $resolver->forgetForRole($roleId));
        });
    }
}
