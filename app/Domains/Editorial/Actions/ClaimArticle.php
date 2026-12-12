<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;
use App\Domains\Settings\Models\SiteSetting;
use JsonException;
use RuntimeException;

class ClaimArticle extends ArticleWorkflowAction
{
    public function handle(Article $article, User $actor): Article
    {
        return $this->run(
            $article,
            $actor,
            'claim',
            'claim',
            null,
            function (Article $lockedArticle) use ($actor): int {
                $revision = $this->pendingRevision($lockedArticle);
                $hours = $this->reviewHours();
                $now = now();

                $lockedArticle->assigned_editor_id = $actor->getKey();
                $lockedArticle->claimed_at = $now;
                $lockedArticle->review_deadline_at = $now->copy()->addHours($hours);

                if (! $this->hasPublishedVersion($lockedArticle)) {
                    $lockedArticle->status = ArticleStatus::InReview;
                }

                return (int) $revision->getKey();
            },
        );
    }

    private function reviewHours(): int
    {
        $setting = SiteSetting::query()
            ->where('setting_key', 'editorial.default_review_hours')
            ->first();

        if ($setting === null) {
            throw new RuntimeException('The default editorial review-hours setting is not configured.');
        }

        try {
            $hours = json_decode(
                (string) $setting->getRawOriginal('setting_value'),
                true,
                512,
                JSON_THROW_ON_ERROR,
            );
        } catch (JsonException $exception) {
            throw new RuntimeException('The default editorial review-hours setting is invalid.', previous: $exception);
        }

        if (! is_int($hours) || $hours < 1) {
            throw new RuntimeException('The default editorial review-hours setting must be a positive integer.');
        }

        return $hours;
    }
}
