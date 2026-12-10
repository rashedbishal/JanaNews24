<?php

namespace App\Domains\Geography\Models;

use App\Domains\Editorial\Models\ArticleLocation;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Upazila extends Model
{
    public $timestamps = false;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'district_id',
        'name',
        'name_en',
        'slug',
    ];

    /**
     * @return BelongsTo<District, $this>
     */
    public function district(): BelongsTo
    {
        return $this->belongsTo(District::class);
    }

    /**
     * @return HasMany<ArticleLocation, $this>
     */
    public function articleLocations(): HasMany
    {
        return $this->hasMany(ArticleLocation::class);
    }
}
