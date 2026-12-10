<?php

namespace App\Domains\Identity\Models;

use App\Domains\Audit\Concerns\Auditable;
use App\Domains\Identity\Services\PermissionResolver;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Role extends Model
{
    use Auditable;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'display_name',
        'description',
        'is_system',
    ];

    /**
     * @return BelongsToMany<Permission, $this, RolePermission>
     */
    public function permissions(): BelongsToMany
    {
        return $this->belongsToMany(Permission::class, 'role_permissions')
            ->using(RolePermission::class);
    }

    /**
     * @return BelongsToMany<User, $this, UserRole>
     */
    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'user_roles')
            ->using(UserRole::class)
            ->withPivot(['assigned_by', 'assigned_at']);
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_system' => 'boolean',
        ];
    }

    protected static function booted(): void
    {
        static::deleting(static function (self $role): void {
            if ($role->is_system) {
                throw new \LogicException('System roles cannot be deleted.');
            }

            app(PermissionResolver::class)->forgetForRole($role);
        });
    }
}
