<?php

namespace App\Domains\NoticeStrip\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Identity\Models\User;
use App\Domains\NoticeStrip\Enums\NoticeSpeed;
use App\Domains\NoticeStrip\Models\NoticeStrip;
use App\Domains\NoticeStrip\Services\NoticeStripLiveList;
use App\Support\TipTap\TipTapPlainText;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ManageNoticeStrips
{
    /**
     * @param  array<string, mixed>  $values
     */
    public function save(?NoticeStrip $noticeStrip, array $values, User $actor): NoticeStrip
    {
        $result = DB::transaction(function () use ($noticeStrip, $values, $actor): NoticeStrip {
            $noticeStrip = $noticeStrip === null
                ? new NoticeStrip
                : NoticeStrip::query()->whereKey($noticeStrip->getKey())->lockForUpdate()->firstOrFail();
            $oldValues = $noticeStrip->exists ? $this->snapshot($noticeStrip) : null;
            $startsAt = $this->date($values['starts_at'] ?? null);
            $endsAt = $this->date($values['ends_at'] ?? null);
            $this->assertValidWindow($startsAt, $endsAt);

            $noticeStrip->fill([
                'message_json' => $values['message_json'],
                'plain_text' => trim(TipTapPlainText::extract($values['message_json'])),
                'speed' => NoticeSpeed::from($values['speed']),
                'is_active' => $values['is_active'],
                'starts_at' => $startsAt,
                'ends_at' => $endsAt,
                'updated_by' => $actor->getKey(),
                ...($noticeStrip->exists ? [] : [
                    'display_order' => ((int) NoticeStrip::query()->max('display_order')) + 1,
                    'created_by' => $actor->getKey(),
                ]),
            ])->save();

            app(AuditLogger::class)->log(
                $oldValues === null ? 'notice_strip.created' : 'notice_strip.updated',
                $noticeStrip,
                $oldValues,
                $this->snapshot($noticeStrip),
            );

            return $noticeStrip->refresh();
        });

        app(NoticeStripLiveList::class)->invalidate();

        return $result;
    }

    public function toggle(NoticeStrip $noticeStrip, bool $isActive, User $actor): NoticeStrip
    {
        $result = DB::transaction(function () use ($noticeStrip, $isActive, $actor): NoticeStrip {
            $noticeStrip = NoticeStrip::query()->whereKey($noticeStrip->getKey())->lockForUpdate()->firstOrFail();
            $oldValues = $this->snapshot($noticeStrip);
            $noticeStrip->forceFill([
                'is_active' => $isActive,
                'updated_by' => $actor->getKey(),
            ])->save();

            app(AuditLogger::class)->log(
                'notice_strip.toggled',
                $noticeStrip,
                $oldValues,
                $this->snapshot($noticeStrip),
            );

            return $noticeStrip->refresh();
        });

        app(NoticeStripLiveList::class)->invalidate();

        return $result;
    }

    public function delete(NoticeStrip $noticeStrip): void
    {
        DB::transaction(function () use ($noticeStrip): void {
            $noticeStrip = NoticeStrip::query()->whereKey($noticeStrip->getKey())->lockForUpdate()->firstOrFail();
            $oldValues = $this->snapshot($noticeStrip);
            $noticeStrip->delete();

            app(AuditLogger::class)->log('notice_strip.deleted', $noticeStrip, $oldValues, null);
        });

        app(NoticeStripLiveList::class)->invalidate();
    }

    /**
     * @param  list<int|string>  $orderedIds
     */
    public function reorder(array $orderedIds): void
    {
        $orderedIds = array_map('intval', $orderedIds);

        DB::transaction(function () use ($orderedIds): void {
            $items = NoticeStrip::query()
                ->whereIn('id', $orderedIds)
                ->lockForUpdate()
                ->get();
            $allIds = NoticeStrip::query()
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

            if ($items->count() !== count($orderedIds) || $expected !== $requested) {
                throw ValidationException::withMessages([
                    'order' => __('admin.errors.all_notice_strips_required'),
                ]);
            }

            if ($allIds === $orderedIds) {
                return;
            }

            $itemsById = $items->keyBy(static fn (NoticeStrip $item): int => (int) $item->getKey());

            foreach ($orderedIds as $index => $itemId) {
                $item = $itemsById->get($itemId);

                if (! $item instanceof NoticeStrip) {
                    throw ValidationException::withMessages([
                        'order' => __('admin.errors.notice_strip_unavailable'),
                    ]);
                }

                $item->forceFill(['display_order' => $index + 1])->save();
            }

            app(AuditLogger::class)->log(
                'notice_strip.reordered',
                'notice_strips',
                ['order' => $allIds],
                ['order' => $orderedIds],
            );
        });

        app(NoticeStripLiveList::class)->invalidate();
    }

    private function date(?string $value): ?CarbonImmutable
    {
        return $value === null ? null : CarbonImmutable::parse($value)->utc();
    }

    private function assertValidWindow(?CarbonImmutable $startsAt, ?CarbonImmutable $endsAt): void
    {
        if ($startsAt !== null && $endsAt !== null && $endsAt->lessThan($startsAt)) {
            throw ValidationException::withMessages([
                'ends_at' => __('admin.errors.end_after_start'),
            ]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function snapshot(NoticeStrip $noticeStrip): array
    {
        return [
            'message_json' => $noticeStrip->message_json,
            'plain_text' => $noticeStrip->plain_text,
            'speed' => $noticeStrip->speed->value,
            'is_active' => $noticeStrip->is_active,
            'starts_at' => $noticeStrip->starts_at?->toIso8601String(),
            'ends_at' => $noticeStrip->ends_at?->toIso8601String(),
            'display_order' => $noticeStrip->display_order,
        ];
    }
}
