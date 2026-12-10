<?php

namespace App\Domains\Advertising\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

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
