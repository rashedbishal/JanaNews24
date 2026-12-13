<?php

namespace App\Domains\NoticeStrip\Services;

use App\Domains\NoticeStrip\Models\NoticeStrip;
use Illuminate\Support\Facades\Cache;

class NoticeStripLiveList
{
    private const CACHE_KEY = 'notice-strips:live:v1';

    /**
     * @return list<array{id: int, content: array<string, mixed>, text: string, speed: string, pixels_per_second: int}>
     */
    public function forPublic(): array
    {
        return Cache::store('redis')->remember(self::CACHE_KEY, 30, static function (): array {
            return array_values(NoticeStrip::query()
                ->live()
                ->get()
                ->map(static fn (NoticeStrip $strip): array => [
                    'id' => (int) $strip->getKey(),
                    'content' => $strip->message_json,
                    'text' => $strip->plain_text,
                    'speed' => $strip->speed->value,
                    'pixels_per_second' => $strip->speed->pixelsPerSecond(),
                ])
                ->all());
        });
    }

    public function invalidate(): void
    {
        Cache::store('redis')->forget(self::CACHE_KEY);
    }
}
