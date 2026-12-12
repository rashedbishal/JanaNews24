<?php

namespace App\Domains\Homepage\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Editorial\Models\Article;
use App\Domains\Homepage\Enums\HomepageSourceType;
use App\Domains\Homepage\Models\HomepageItem;
use App\Domains\Homepage\Models\HomepageSection;
use App\Domains\Homepage\Services\HomepageBuilder;
use App\Domains\Identity\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ManageHomepageItems
{
    /**
     * @param  array{article_id: int|string}  $values
     */
    public function add(HomepageSection $section, array $values, User $actor): HomepageItem
    {
        $item = DB::transaction(function () use ($section, $values, $actor): HomepageItem {
            $section = HomepageSection::query()->whereKey($section->getKey())->lockForUpdate()->firstOrFail();

            if (! in_array($section->source_type, [HomepageSourceType::Manual, HomepageSourceType::Category], true)) {
                throw ValidationException::withMessages([
                    'article_id' => 'শুধু সম্পাদকের নির্বাচন বা বিভাগ-ভিত্তিক সেকশনে সংবাদ যোগ করা যায়।',
                ]);
            }

            $article = Article::query()
                ->publicVisible()
                ->whereKey($values['article_id'])
                ->lockForUpdate()
                ->first();

            if (! $article instanceof Article) {
                throw ValidationException::withMessages([
                    'article_id' => 'শুধু বর্তমানে প্রকাশিত সংবাদ যোগ করা যাবে।',
                ]);
            }

            if (HomepageItem::query()->where('section_id', $section->getKey())->where('article_id', $article->getKey())->exists()) {
                throw ValidationException::withMessages([
                    'article_id' => 'এই সংবাদটি সেকশনে আগে থেকেই আছে।',
                ]);
            }

            $item = new HomepageItem([
                'section_id' => $section->getKey(),
                'article_id' => $article->getKey(),
                'display_order' => ((int) HomepageItem::query()
                    ->where('section_id', $section->getKey())
                    ->max('display_order')) + 1,
                'added_by' => $actor->getKey(),
            ]);
            $item->save();

            app(AuditLogger::class)->log('homepage_item.added', $item, null, $this->snapshot($item));

            return $item->refresh();
        });

        app(HomepageBuilder::class)->invalidate();

        return $item;
    }

    /**
     * @param  array{is_featured: bool, starts_at: ?string, ends_at: ?string}  $values
     */
    public function update(HomepageItem $item, array $values): HomepageItem
    {
        $item = DB::transaction(function () use ($item, $values): HomepageItem {
            $item = HomepageItem::query()->whereKey($item->getKey())->lockForUpdate()->firstOrFail();
            $startsAt = $this->date($values['starts_at'] ?? null);
            $endsAt = $this->date($values['ends_at'] ?? null);
            $this->assertValidWindow($startsAt, $endsAt);

            if ($values['is_featured']) {
                $this->clearOtherFeaturedItems((int) $item->section_id, (int) $item->getKey());
            }

            $oldValues = $this->snapshot($item);
            $item->fill([
                'is_featured' => $values['is_featured'],
                'starts_at' => $startsAt,
                'ends_at' => $endsAt,
            ])->save();

            app(AuditLogger::class)->log('homepage_item.updated', $item, $oldValues, $this->snapshot($item));

            return $item->refresh();
        });

        app(HomepageBuilder::class)->invalidate();

        return $item;
    }

    public function delete(HomepageItem $item): void
    {
        DB::transaction(function () use ($item): void {
            $item = HomepageItem::query()->whereKey($item->getKey())->lockForUpdate()->firstOrFail();
            $oldValues = $this->snapshot($item);
            $item->delete();

            app(AuditLogger::class)->log('homepage_item.deleted', $item, $oldValues, null);
        });

        app(HomepageBuilder::class)->invalidate();
    }

    /**
     * @param  list<int|string>  $orderedIds
     */
    public function reorder(HomepageSection $section, array $orderedIds): void
    {
        $orderedIds = array_map('intval', $orderedIds);

        DB::transaction(function () use ($section, $orderedIds): void {
            $section = HomepageSection::query()->whereKey($section->getKey())->lockForUpdate()->firstOrFail();
            $items = HomepageItem::query()
                ->where('section_id', $section->getKey())
                ->whereIn('id', $orderedIds)
                ->lockForUpdate()
                ->get();

            if ($items->count() !== count($orderedIds)) {
                throw ValidationException::withMessages([
                    'order' => 'এক বা একাধিক হোমপেজ আইটেম এই সেকশনের অংশ নয়।',
                ]);
            }

            $allIds = HomepageItem::query()
                ->where('section_id', $section->getKey())
                ->orderBy('display_order')
                ->orderBy('id')
                ->lockForUpdate()
                ->pluck('id')
                ->map(static fn (int|string $id): int => (int) $id)
                ->all();
            $expected = $allIds;
            $requested = $orderedIds;
            sort($expected);
            sort($requested);

            if ($expected !== $requested) {
                throw ValidationException::withMessages([
                    'order' => 'এই সেকশনের সব আইটেম একসঙ্গে সাজাতে হবে।',
                ]);
            }

            if ($allIds === $orderedIds) {
                return;
            }

            $itemsById = $items->keyBy(static fn (HomepageItem $item): int => (int) $item->getKey());

            foreach ($orderedIds as $index => $itemId) {
                $item = $itemsById->get($itemId);

                if (! $item instanceof HomepageItem) {
                    throw ValidationException::withMessages([
                        'order' => 'এক বা একাধিক হোমপেজ আইটেম এই সেকশনের অংশ নয়।',
                    ]);
                }

                $item->display_order = $index + 1;
                $item->save();
            }

            app(AuditLogger::class)->log(
                'homepage_item.reordered',
                $section,
                ['order' => $allIds],
                ['order' => $orderedIds],
            );
        });

        app(HomepageBuilder::class)->invalidate();
    }

    private function clearOtherFeaturedItems(int $sectionId, int $exceptId): void
    {
        $items = HomepageItem::query()
            ->where('section_id', $sectionId)
            ->where('is_featured', true)
            ->where('id', '<>', $exceptId)
            ->lockForUpdate()
            ->get();

        foreach ($items as $item) {
            $oldValues = $this->snapshot($item);
            $item->is_featured = false;
            $item->save();

            app(AuditLogger::class)->log('homepage_item.updated', $item, $oldValues, $this->snapshot($item));
        }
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
    private function snapshot(HomepageItem $item): array
    {
        return [
            'section_id' => (int) $item->section_id,
            'article_id' => (int) $item->article_id,
            'display_order' => $item->display_order,
            'is_featured' => $item->is_featured,
            'starts_at' => $item->starts_at?->toIso8601String(),
            'ends_at' => $item->ends_at?->toIso8601String(),
        ];
    }
}
