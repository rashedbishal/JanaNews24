<?php

namespace App\Domains\NoticeStrip\Models;

use App\Domains\Identity\Models\User;
use App\Domains\NoticeStrip\Enums\NoticeSpeed;
use App\Domains\NoticeStrip\Enums\NoticeStripStatus;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property array<string, mixed> $message_json
 * @property string $plain_text
 * @property NoticeSpeed $speed
 * @property bool $is_active
 * @property CarbonImmutable|null $starts_at
 * @property CarbonImmutable|null $ends_at
 * @property int $display_order
 */
class NoticeStrip extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'message_json',
        'plain_text',
        'speed',
        'is_active',
        'starts_at',
        'ends_at',
        'display_order',
        'created_by',
        'updated_by',
    ];

    /**
     * @return BelongsTo<User, $this>
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function updater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    /**
     * @param  Builder<NoticeStrip>  $query
     * @return Builder<NoticeStrip>
     */
    public function scopeLive(Builder $query, ?CarbonImmutable $now = null): Builder
    {
        $now ??= CarbonImmutable::now('UTC');

        return $query
            ->where('is_active', true)
            ->where(fn (Builder $dates): Builder => $dates
                ->whereNull('starts_at')
                ->orWhere('starts_at', '<=', $now))
            ->where(fn (Builder $dates): Builder => $dates
                ->whereNull('ends_at')
                ->orWhere('ends_at', '>', $now))
            ->orderBy('display_order')
            ->orderBy('id');
    }

    public function status(?CarbonImmutable $now = null): NoticeStripStatus
    {
        $now ??= CarbonImmutable::now('UTC');

        if (! $this->is_active) {
            return NoticeStripStatus::Inactive;
        }

        if ($this->ends_at !== null && $this->ends_at->lessThanOrEqualTo($now)) {
            return NoticeStripStatus::Expired;
        }

        if ($this->starts_at !== null && $this->starts_at->isAfter($now)) {
            return NoticeStripStatus::Scheduled;
        }

        return NoticeStripStatus::Live;
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'message_json' => 'array',
            'speed' => NoticeSpeed::class,
            'is_active' => 'boolean',
            'starts_at' => 'immutable_datetime',
            'ends_at' => 'immutable_datetime',
            'display_order' => 'integer',
            'created_by' => 'integer',
            'updated_by' => 'integer',
        ];
    }
}
