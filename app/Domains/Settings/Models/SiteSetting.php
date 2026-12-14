<?php

namespace App\Domains\Settings\Models;

use App\Domains\Identity\Models\User;
use App\Domains\Settings\Services\PublicSeoCache;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use JsonException;

/**
 * @property array<mixed>|string|int|float|bool|null $setting_value
 */
class SiteSetting extends Model
{
    public const UPDATED_AT = 'updated_at';

    public const CREATED_AT = null;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'setting_key',
        'setting_value',
        'description',
        'updated_by',
        'updated_at',
    ];

    /**
     * @return BelongsTo<User, $this>
     */
    public function updatedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'setting_value' => 'array',
            'updated_at' => 'datetime',
        ];
    }

    /**
     * @throws JsonException
     */
    public function setJsonValue(mixed $value): void
    {
        $this->attributes['setting_value'] = json_encode(
            $value,
            JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE,
        );
    }

    protected static function booted(): void
    {
        static::saved(static function (): void {
            app(PublicSeoCache::class)->invalidate();
        });
        static::deleted(static function (): void {
            app(PublicSeoCache::class)->invalidate();
        });
    }
}
