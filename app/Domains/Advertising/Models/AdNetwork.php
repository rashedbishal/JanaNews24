<?php

namespace App\Domains\Advertising\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property array<string, mixed>|null $config
 */
class AdNetwork extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'provider',
        'publisher_id',
        'config',
        'is_active',
    ];

    /**
     * @return HasMany<Advertisement, $this>
     */
    public function advertisements(): HasMany
    {
        return $this->hasMany(Advertisement::class);
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'config' => 'array',
            'is_active' => 'boolean',
        ];
    }
}
