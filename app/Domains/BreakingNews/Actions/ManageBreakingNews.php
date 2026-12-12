<?php

namespace App\Domains\BreakingNews\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\BreakingNews\Models\BreakingNews;
use App\Domains\BreakingNews\Services\BreakingNewsBuilder;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ManageBreakingNews
{
    /**
     * @param  array<string, mixed>  $values
     */
    public function save(?BreakingNews $breakingNews, array $values, User $actor): BreakingNews
    {
        $result = DB::transaction(function () use ($breakingNews, $values, $actor): BreakingNews {
            $breakingNews = $breakingNews === null
                ? new BreakingNews
                : BreakingNews::query()->whereKey($breakingNews->getKey())->lockForUpdate()->firstOrFail();
            $oldValues = $breakingNews->exists ? $this->snapshot($breakingNews) : null;

            $sameArticle = $breakingNews->exists
                && (int) $breakingNews->article_id === (int) $values['article_id'];
            $articleQuery = $sameArticle ? Article::withTrashed() : Article::query();
            $article = $articleQuery->whereKey($values['article_id'])
                ->lockForUpdate()
                ->first();

            if (! $article instanceof Article) {
                throw ValidationException::withMessages([
                    'article_id' => 'শুধু বর্তমানে প্রকাশিত সংবাদ ব্রেকিং নিউজে যোগ করা যাবে।',
                ]);
            }

            $isPublic = $article->status === ArticleStatus::Published
                && $article->deleted_at === null;

            if ((! $sameArticle || $values['is_active']) && ! $isPublic) {
                throw ValidationException::withMessages([
                    'article_id' => 'শুধু বর্তমানে প্রকাশিত সংবাদ সক্রিয় ব্রেকিং নিউজে রাখা যাবে।',
                ]);
            }

            $duplicate = BreakingNews::query()
                ->where('article_id', $article->getKey())
                ->when($breakingNews->exists, fn ($query) => $query->where('id', '<>', $breakingNews->getKey()))
                ->lockForUpdate()
                ->exists();

            if ($duplicate) {
                throw ValidationException::withMessages([
                    'article_id' => 'এই সংবাদটি ব্রেকিং নিউজে আগে থেকেই আছে।',
                ]);
            }

            $startsAt = $this->date($values['starts_at'] ?? null);
            $endsAt = $this->date($values['ends_at'] ?? null);
            $this->assertValidWindow($startsAt, $endsAt);

            $breakingNews->fill([
                'article_id' => $article->getKey(),
                'headline_override' => filled($values['headline_override'] ?? null)
                    ? trim((string) $values['headline_override'])
                    : null,
                'starts_at' => $startsAt,
                'ends_at' => $endsAt,
                'is_active' => $values['is_active'],
                ...($breakingNews->exists ? [] : [
                    'display_order' => ((int) BreakingNews::query()->max('display_order')) + 1,
                    'created_by' => $actor->getKey(),
                ]),
            ])->save();

            app(AuditLogger::class)->log(
                $oldValues === null ? 'breaking_news.created' : 'breaking_news.updated',
                $breakingNews,
                $oldValues,
                $this->snapshot($breakingNews),
            );

            return $breakingNews->refresh();
        });

        app(BreakingNewsBuilder::class)->invalidate();

        return $result;
    }

    public function delete(BreakingNews $breakingNews): void
    {
        DB::transaction(function () use ($breakingNews): void {
            $breakingNews = BreakingNews::query()->whereKey($breakingNews->getKey())->lockForUpdate()->firstOrFail();
            $oldValues = $this->snapshot($breakingNews);
            $breakingNews->delete();

            app(AuditLogger::class)->log('breaking_news.deleted', $breakingNews, $oldValues, null);
        });

        app(BreakingNewsBuilder::class)->invalidate();
    }

    /**
     * @param  list<int|string>  $orderedIds
     */
    public function reorder(array $orderedIds): void
    {
        $orderedIds = array_map('intval', $orderedIds);

        DB::transaction(function () use ($orderedIds): void {
            $items = BreakingNews::query()
                ->whereIn('id', $orderedIds)
                ->lockForUpdate()
                ->get();

            if ($items->count() !== count($orderedIds)) {
                throw ValidationException::withMessages([
                    'order' => 'এক বা একাধিক ব্রেকিং নিউজ আর উপলভ্য নেই।',
                ]);
            }

            $allIds = BreakingNews::query()->orderBy('display_order')->orderBy('id')->lockForUpdate()->pluck('id')
                ->map(static fn (int|string $id): int => (int) $id)
                ->all();
            $expected = $allIds;
            $requested = $orderedIds;
            sort($expected);
            sort($requested);

            if ($expected !== $requested) {
                throw ValidationException::withMessages([
                    'order' => 'সব ব্রেকিং নিউজ একসঙ্গে সাজাতে হবে।',
                ]);
            }

            if ($allIds === $orderedIds) {
                return;
            }

            $itemsById = $items->keyBy(static fn (BreakingNews $item): int => (int) $item->getKey());

            foreach ($orderedIds as $index => $itemId) {
                $item = $itemsById->get($itemId);

                if (! $item instanceof BreakingNews) {
                    throw ValidationException::withMessages([
                        'order' => 'এক বা একাধিক ব্রেকিং নিউজ আর উপলভ্য নেই।',
                    ]);
                }

                $item->display_order = $index + 1;
                $item->save();
            }

            app(AuditLogger::class)->log(
                'breaking_news.reordered',
                'breaking_news',
                ['order' => $allIds],
                ['order' => $orderedIds],
            );
        });

        app(BreakingNewsBuilder::class)->invalidate();
    }

    private function date(?string $value): ?CarbonImmutable
    {
        return $value === null ? null : CarbonImmutable::parse($value)->utc();
    }

    private function assertValidWindow(?CarbonImmutable $startsAt, ?CarbonImmutable $endsAt): void
    {
        if ($startsAt !== null && $endsAt !== null && $endsAt->lessThan($startsAt)) {
            throw ValidationException::withMessages([
                'ends_at' => 'শেষের সময় শুরুর সময়ের পরে হতে হবে।',
            ]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function snapshot(BreakingNews $breakingNews): array
    {
        return [
            'article_id' => (int) $breakingNews->article_id,
            'headline_override' => $breakingNews->headline_override,
            'display_order' => $breakingNews->display_order,
            'starts_at' => $breakingNews->starts_at?->toIso8601String(),
            'ends_at' => $breakingNews->ends_at?->toIso8601String(),
            'is_active' => $breakingNews->is_active,
        ];
    }
}
