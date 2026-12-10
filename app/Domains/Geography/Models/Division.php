<?php

namespace App\Domains\Geography\Models;

use App\Domains\Editorial\Models\ArticleLocation;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Division extends Model
{
    public $timestamps = false;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'name_en',
        'slug',
    ];

    /**
     * @return HasMany<District, $this>
     */
    public function districts(): HasMany
    {
        return $this->hasMany(District::class);
    }

    /**
     * @return HasMany<ArticleLocation, $this>
     */
    public function articleLocations(): HasMany
    {
        return $this->hasMany(ArticleLocation::class);
    }
}
