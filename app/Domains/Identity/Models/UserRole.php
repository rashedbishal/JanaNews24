<?php

namespace App\Domains\Identity\Models;

use App\Domains\Identity\Services\PermissionResolver;
use Illuminate\Database\Eloquent\Relations\Pivot;

class UserRole extends Pivot
{
    public $incrementing = false;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'user_id',
        'role_id',
        'assigned_by',
        'assigned_at',
    ];

    protected $table = 'user_roles';

    protected static function booted(): void
    {
        static::saved(static function (self $pivot): void {
            app(PermissionResolver::class)->forgetForUser((int) $pivot->user_id);
        });

        static::deleted(static function (self $pivot): void {
            app(PermissionResolver::class)->forgetForUser((int) $pivot->user_id);
        });
    }
}
