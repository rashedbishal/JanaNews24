<?php

namespace App\Domains\Identity\Models;

use App\Domains\Contributors\Models\Contributor;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Enums\StaffRole;
use App\Domains\Media\Models\Media;
use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\UseFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * @property int $id
 * @property string $name
 * @property string|null $email
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property StaffRole $role
 * @property Carbon|null $last_login_at
 * @property string|null $remember_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[UseFactory(UserFactory::class)]
class User extends Authenticatable implements MustVerifyEmail
{
    public const BIO_MAX_LENGTH = 500;

    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, SoftDeletes;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'role' => 'admin',
    ];

    /**
     * @var list<string>|null
     */
    private ?array $permissionCache = null;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'phone',
        'password',
        'avatar_media_id',
        'designation',
        'bio',
        'is_active',
        'ui_locale',
        'last_login_at',
    ];

    /**
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'role' => StaffRole::class,
            'is_active' => 'boolean',
            'last_login_at' => 'datetime',
        ];
    }

    public function hasPermission(AdminPermission|string $permission): bool
    {
        $permission = $permission instanceof AdminPermission
            ? $permission
            : AdminPermission::tryFrom($permission);

        if ($permission === null || ! $this->is_active || $this->trashed()) {
            return false;
        }

        if ($this->role === StaffRole::SuperAdmin) {
            return true;
        }

        if ($this->permissionCache === null) {
            $permissions = DB::table('user_permissions')
                ->where('user_id', $this->getKey())
                ->pluck('permission')
                ->filter(static fn (mixed $value): bool => is_string($value))
                ->values()
                ->all();
            $this->permissionCache = array_values($permissions);
        }

        if (! in_array($permission->value, $this->permissionCache, true)) {
            return false;
        }

        foreach ($permission->requires() as $required) {
            if (! in_array($required->value, $this->permissionCache, true)) {
                return false;
            }
        }

        return true;
    }

    /**
     * @return HasOne<Contributor, $this>
     */
    public function contributor(): HasOne
    {
        return $this->hasOne(Contributor::class);
    }

    /**
     * @return HasMany<Article, $this>
     */
    public function articles(): HasMany
    {
        return $this->hasMany(Article::class, 'author_id');
    }

    /**
     * @return BelongsTo<Media, $this>
     */
    public function avatar(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'avatar_media_id');
    }
}
