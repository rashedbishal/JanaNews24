<?php

namespace App\Domains\Advertising\Models;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $advertisement_id
 * @property string $placement_key
 * @property string $page_type
 * @property CarbonImmutable|null $start_at
 * @property CarbonImmutable|null $end_at
 * @property int $display_order
 * @property bool $is_active
 * @property-read Advertisement $advertisement
 */
class AdPlacement extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'advertisement_id',
        'placement_key',
        'page_type',
        'start_at',
        'end_at',
        'display_order',
        'is_active',
    ];

    /**
     * @return BelongsTo<Advertisement, $this>
     */
    public function advertisement(): BelongsTo
    {
        return $this->belongsTo(Advertisement::class);
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'start_at' => 'datetime',
            'end_at' => 'datetime',
            'display_order' => 'integer',
            'is_active' => 'boolean',
        ];
    }
}
