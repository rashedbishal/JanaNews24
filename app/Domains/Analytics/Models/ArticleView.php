<?php

namespace App\Domains\Analytics\Models;

use App\Domains\Editorial\Models\Article;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $article_id
 * @property Carbon $viewed_at
 * @property string $visitor_hash
 * @property string|null $referrer_domain
 * @property string|null $device_type
 */
class ArticleView extends Model
{
    public $timestamps = false;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'article_id',
        'viewed_at',
        'visitor_hash',
        'referrer_domain',
        'device_type',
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
            'viewed_at' => 'datetime',
        ];
    }
}
