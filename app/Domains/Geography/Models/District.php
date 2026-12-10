<?php

namespace App\Domains\Geography\Models;

use App\Domains\Editorial\Models\ArticleLocation;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class District extends Model
{
    public $timestamps = false;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'division_id',
        'name',
        'name_en',
        'slug',
    ];

    /**
     * @return BelongsTo<Division, $this>
     */
    public function division(): BelongsTo
    {
        return $this->belongsTo(Division::class);
    }

    /**
     * @return HasMany<Upazila, $this>
     */
    public function upazilas(): HasMany
    {
        return $this->hasMany(Upazila::class);
    }

    /**
     * @return HasMany<ArticleLocation, $this>
     */
    public function articleLocations(): HasMany
    {
        return $this->hasMany(ArticleLocation::class);
    }
}
