<?php

namespace App\Domains\Editorial\Services;

use App\Domains\Editorial\Models\Article;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;

class ArticleSearch
{
    private const PER_PAGE = 20;

    public function __construct(private readonly PublicArticleListings $articleListings) {}

    /**
     * @return LengthAwarePaginator<int, Article>
     */
    public function search(
        string $query,
        ?int $categoryId,
        ?string $from,
        ?string $to,
        int $page = 1,
        ?string $categorySlug = null,
    ): LengthAwarePaginator {
        $searchTerm = $this->sanitize($query);
        $articles = Article::query()->publicVisible();
        $this->articleListings->selectCardFields($articles);
        $articles->addSelect('articles.body_plain_text');

        if ($searchTerm === '') {
            $articles->whereRaw('1 = 0')->selectRaw('0 AS search_relevance');
        } elseif (mb_strlen($searchTerm) === 1) {
            $articles
                ->where('articles.title', 'like', '%'.addcslashes($searchTerm, '\\%_').'%')
                ->selectRaw('1 AS search_relevance');
        } else {
            $booleanQuery = implode(' ', array_map(
                static fn (string $term): string => '+'.$term,
                $this->terms($searchTerm),
            ));
            $fullText = 'MATCH(articles.title, articles.summary, articles.body_plain_text) AGAINST (? IN BOOLEAN MODE)';
            $articles
                ->selectRaw("{$fullText} AS search_relevance", [$booleanQuery])
                ->whereRaw($fullText, [$booleanQuery]);
        }

        if ($categoryId !== null) {
            $articles->where(static function (Builder $categoryQuery) use ($categoryId): void {
                $categoryQuery
                    ->where('articles.category_id', $categoryId)
                    ->orWhereHas('categories', static fn (Builder $query) => $query
                        ->where('categories.id', $categoryId));
            });
        }

        if ($from !== null) {
            $articles->where(
                'articles.published_at',
                '>=',
                CarbonImmutable::parse($from, 'Asia/Dhaka')->startOfDay()->utc(),
            );
        }

        if ($to !== null) {
            $articles->where(
                'articles.published_at',
                '<',
                CarbonImmutable::parse($to, 'Asia/Dhaka')->startOfDay()->addDay()->utc(),
            );
        }

        return $articles
            ->orderByDesc('search_relevance')
            ->orderByDesc('articles.published_at')
            ->orderByDesc('articles.id')
            ->paginate(self::PER_PAGE, ['*'], 'page', max(1, $page))
            ->appends(array_filter([
                'q' => $query,
                'category' => $categorySlug,
                'from' => $from,
                'to' => $to,
            ], static fn (mixed $value): bool => $value !== null && $value !== ''));
    }

    /**
     * @return list<string>
     */
    public function terms(string $query): array
    {
        $sanitized = $this->sanitize($query);
        $terms = preg_split('/\s+/u', $sanitized, -1, PREG_SPLIT_NO_EMPTY);

        return $terms === false ? [] : array_values(array_unique($terms));
    }

    /**
     * @param  list<string>  $terms
     */
    public function snippet(Article $article, array $terms): string
    {
        $text = trim($article->body_plain_text ?: $article->summary ?? '');

        if ($text === '') {
            return '';
        }

        $matchPosition = null;
        foreach ($terms as $term) {
            $position = mb_stripos($text, $term);

            if ($position !== false && ($matchPosition === null || $position < $matchPosition)) {
                $matchPosition = $position;
            }
        }

        if ($matchPosition === null) {
            return mb_substr($text, 0, 220);
        }

        $start = max(0, $matchPosition - 70);
        $snippet = mb_substr($text, $start, 220);

        return ($start > 0 ? '…' : '').$snippet.(mb_strlen($text) > $start + 220 ? '…' : '');
    }

    private function sanitize(string $query): string
    {
        $query = preg_replace('/[+\-<>()~*"@]/u', ' ', $query) ?? '';
        $query = preg_replace('/\b(?:AND|OR|NOT)\b/iu', ' ', $query) ?? '';
        $query = preg_replace('/[^\p{L}\p{M}\p{N}\s]/u', ' ', $query) ?? '';
        $query = preg_replace('/\s+/u', ' ', trim($query)) ?? '';

        return trim($query);
    }
}
