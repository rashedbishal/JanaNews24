<?php

namespace App\Domains\Analytics\Models;

use App\Domains\Editorial\Models\Article;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $article_id
 * @property Carbon $date
 * @property int $views
 * @property int $unique_visitors
 */
class ArticleViewDaily extends Model
{
    public $timestamps = false;

    protected $table = 'article_view_daily';

    /**
     * @var list<string>
     */
    protected $fillable = [
        'article_id',
        'date',
        'views',
        'unique_visitors',
    ];

    /**
     * @return BelongsTo<Article, $this>
     */
    public function article(): BelongsTo
    {
        return $this->belongsTo(Article::class);
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'date' => 'date',
            'views' => 'integer',
            'unique_visitors' => 'integer',
        ];
    }
}
