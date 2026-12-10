<?php

namespace App\Domains\Taxonomy\Models;

use Illuminate\Database\Eloquent\Relations\Pivot;

class ArticleCategory extends Pivot
{
    public $incrementing = false;

    protected $table = 'article_categories';

    /**
     * @var list<string>
     */
    protected $fillable = [
        'article_id',
        'category_id',
        'is_primary',
    ];

    protected static function booted(): void
    {
        static::saving(static function (self $pivot): void {
            Category::assertAssignableToArticles($pivot->category_id, 'category_ids');
        });
    }
}
