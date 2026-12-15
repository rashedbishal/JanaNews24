<?php

namespace App\Domains\Advertising\Models;

use App\Domains\Advertising\Enums\AdType;
use App\Domains\Media\Models\Media;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int|null $campaign_id
 * @property int|null $ad_network_id
 * @property string $title
 * @property AdType $ad_type
 * @property int|null $media_id
 * @property int|null $mobile_media_id
 * @property string|null $target_url
 * @property string|null $html_code
 * @property string|null $network_slot_code
 * @property string $status
 * @property-read AdCampaign|null $campaign
 * @property-read AdNetwork|null $network
 * @property-read Media|null $media
 * @property-read Media|null $mobileMedia
 */
class Advertisement extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'campaign_id',
        'ad_network_id',
        'title',
        'ad_type',
        'media_id',
        'mobile_media_id',
        'target_url',
        'html_code',
        'network_slot_code',
        'status',
    ];

    /**
     * @return HasMany<AdPlacement, $this>
     */
    public function placements(): HasMany
    {
        return $this->hasMany(AdPlacement::class);
    }

    /**
     * @return BelongsTo<AdNetwork, $this>
     */
    public function network(): BelongsTo
    {
        return $this->belongsTo(AdNetwork::class, 'ad_network_id');
    }

    /**
     * @return BelongsTo<AdCampaign, $this>
     */
    public function campaign(): BelongsTo
    {
        return $this->belongsTo(AdCampaign::class);
    }

    /**
     * @return BelongsTo<Media, $this>
     */
    public function media(): BelongsTo
    {
        return $this->belongsTo(Media::class);
    }

    /**
     * Optional picture shown instead of the main one on narrow (phone) screens.
     *
     * @return BelongsTo<Media, $this>
     */
    public function mobileMedia(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'mobile_media_id');
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'ad_type' => AdType::class,
        ];
    }
}
