<?php

namespace App\Domains\Identity\Models;

use App\Domains\Identity\Services\PermissionResolver;
use Illuminate\Database\Eloquent\Relations\Pivot;

class RolePermission extends Pivot
{
    public $incrementing = false;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'role_id',
        'permission_id',
    ];

    protected $table = 'role_permissions';

    protected static function booted(): void
    {
        static::saved(static function (self $pivot): void {
            app(PermissionResolver::class)->forgetForRole((int) $pivot->role_id);
        });

        static::deleted(static function (self $pivot): void {
            app(PermissionResolver::class)->forgetForRole((int) $pivot->role_id);
        });
    }
}
