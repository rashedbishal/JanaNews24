<?php

namespace App\Domains\Editorial\Services;

use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use Carbon\CarbonImmutable;
use Illuminate\Validation\ValidationException;

class ArticlePublicationDates
{
    /**
     * @param  array<string, mixed>  $data
     * @return array{published_at: CarbonImmutable, go_live_at: CarbonImmutable}
     */
    public function resolve(ArticleStatus $status, array $data, ?Article $article = null): array
    {
        $now = CarbonImmutable::now('UTC');
        $goLiveAt = match ($status) {
            ArticleStatus::Published => $now,
            ArticleStatus::Scheduled => $this->parse($data['go_live_at'] ?? null, 'go_live_at'),
            default => throw ValidationException::withMessages([
                'status' => 'সংবাদটি প্রকাশিত অথবা নির্ধারিত সময়ে প্রকাশিত হতে হবে।',
            ]),
        };

        if ($status === ArticleStatus::Scheduled && $goLiveAt->lessThanOrEqualTo($now)) {
            throw ValidationException::withMessages([
                'go_live_at' => 'প্রকাশের সময় ভবিষ্যতের হতে হবে।',
            ]);
        }

        $publishedAt = filled($data['published_at'] ?? null)
            ? $this->parse($data['published_at'], 'published_at')
            : (($article === null ? null : $article->published_at) ?? $goLiveAt);

        if ($publishedAt->greaterThan($goLiveAt)) {
            throw ValidationException::withMessages([
                'published_at' => 'প্রকাশের তারিখ ও সময়, লাইভ হওয়ার সময়ের পরে হতে পারবে না।',
            ]);
        }

        return [
            'published_at' => $publishedAt,
            'go_live_at' => $goLiveAt,
        ];
    }

    private function parse(mixed $value, string $field): CarbonImmutable
    {
        if (! is_string($value) || trim($value) === '') {
            throw ValidationException::withMessages([
                $field => 'তারিখ ও সময় আবশ্যক।',
            ]);
        }

        $date = CarbonImmutable::createFromFormat('!Y-m-d\TH:i', $value, 'Asia/Dhaka');

        if ($date === null) {
            throw ValidationException::withMessages([
                $field => 'তারিখ ও সময়ের বিন্যাস সঠিক নয়।',
            ]);
        }

        return $date->utc();
    }
}
