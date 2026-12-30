<?php

namespace App\Domains\Editorial\Services;

use App\Domains\Editorial\Models\Article;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\MySqlConnection;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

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
        } elseif ($this->usesFullText()) {
            $booleanQuery = implode(' ', array_map(
                static fn (string $term): string => '+'.$term,
                $this->terms($searchTerm),
            ));
            $fullText = 'MATCH(articles.title, articles.summary, articles.body_plain_text) AGAINST (? IN BOOLEAN MODE)';
            $articles
                ->selectRaw("{$fullText} AS search_relevance", [$booleanQuery])
                ->whereRaw($fullText, [$booleanQuery]);
        } else {
            $this->applyLikeSearch($articles, $this->terms($searchTerm));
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
     * The full-text index needs MySQL's ngram parser, which MariaDB does not have.
     */
    public function usesFullText(): bool
    {
        $driver = (string) config('search.articles', 'auto');

        if ($driver !== 'auto') {
            return $driver === 'fulltext';
        }

        $connection = DB::connection();

        return $connection instanceof MySqlConnection && ! $connection->isMaria();
    }

    /**
     * Every term must appear in the title, summary or body; a title hit ranks highest.
     *
     * @param  Builder<Article>  $articles
     * @param  list<string>  $terms
     */
    private function applyLikeSearch(Builder $articles, array $terms): void
    {
        $relevance = [];
        $bindings = [];

        foreach ($terms as $term) {
            $pattern = '%'.addcslashes($term, '\\%_').'%';

            $articles->where(static function (Builder $match) use ($pattern): void {
                $match
                    ->where('articles.title', 'like', $pattern)
                    ->orWhere('articles.summary', 'like', $pattern)
                    ->orWhere('articles.body_plain_text', 'like', $pattern);
            });

            $relevance[] = '(CASE WHEN articles.title LIKE ? THEN 4 ELSE 0 END'
                .' + CASE WHEN articles.summary LIKE ? THEN 2 ELSE 0 END'
                .' + CASE WHEN articles.body_plain_text LIKE ? THEN 1 ELSE 0 END)';
            array_push($bindings, $pattern, $pattern, $pattern);
        }

        $articles->selectRaw(implode(' + ', $relevance).' AS search_relevance', $bindings);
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
