<?php

namespace App\Domains\Advertising\Models;

use App\Domains\Identity\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property string $name
 * @property string $advertiser_name
 * @property CarbonImmutable|null $start_at
 * @property CarbonImmutable|null $end_at
 * @property string $status
 * @property string|null $budget_bdt
 * @property int|null $created_by
 */
class AdCampaign extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'advertiser_name',
        'start_at',
        'end_at',
        'status',
        'budget_bdt',
        'created_by',
    ];

    /**
     * @return HasMany<Advertisement, $this>
     */
    public function advertisements(): HasMany
    {
        return $this->hasMany(Advertisement::class, 'campaign_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'start_at' => 'datetime',
            'end_at' => 'datetime',
            'budget_bdt' => 'decimal:2',
        ];
    }
}
