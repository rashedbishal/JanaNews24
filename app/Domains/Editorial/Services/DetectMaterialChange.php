<?php

namespace App\Domains\Editorial\Services;

use App\Domains\Editorial\Models\ArticleRevision;
use App\Domains\Settings\Models\SiteSetting;
use RuntimeException;

class DetectMaterialChange
{
    /**
     * @return array{flags: array<string, bool>, body_difference_ratio: float, headline_similarity: float}
     */
    public function handle(ArticleRevision $draft, ArticleRevision $published): array
    {
        $headlineSimilarity = $this->tokenSimilarity($draft->title, $published->title);
        $threshold = $this->bodyThreshold();
        $bodyDifferenceRatio = $this->wordDifferenceRatio(
            $published->body_plain_text ?? '',
            $draft->body_plain_text ?? '',
            $threshold,
        );
        $flags = [
            'headline_changed' => $headlineSimilarity < 0.8,
            'primary_category_changed' => (int) $draft->category_id !== (int) $published->category_id,
            'body_substantially_changed' => $bodyDifferenceRatio > $threshold,
        ];

        return [
            'flags' => $flags,
            'body_difference_ratio' => $bodyDifferenceRatio,
            'headline_similarity' => $headlineSimilarity,
        ];
    }

    private function bodyThreshold(): float
    {
        $rawValue = SiteSetting::query()
            ->where('setting_key', 'editorial.material_body_threshold')
            ->value('setting_value');

        if ($rawValue === null) {
            return 0.15;
        }

        $decoded = json_decode((string) $rawValue, true);

        if (! is_numeric($decoded) || (float) $decoded < 0 || (float) $decoded > 1) {
            throw new RuntimeException('The editorial material body threshold setting is invalid.');
        }

        return (float) $decoded;
    }

    private function tokenSimilarity(string $left, string $right): float
    {
        $leftTokens = $this->tokenCounts($left);
        $rightTokens = $this->tokenCounts($right);
        $allTokens = array_unique([...array_keys($leftTokens), ...array_keys($rightTokens)]);
        $intersection = 0;
        $tokenTotal = array_sum($leftTokens) + array_sum($rightTokens);

        foreach ($allTokens as $token) {
            $intersection += min($leftTokens[$token] ?? 0, $rightTokens[$token] ?? 0);
        }

        return $tokenTotal === 0 ? 1.0 : (2 * $intersection) / $tokenTotal;
    }

    private function wordDifferenceRatio(string $oldText, string $newText, float $threshold): float
    {
        $oldWords = $this->tokens($oldText);
        $newWords = $this->tokens($newText);
        $maximumLength = max(count($oldWords), count($newWords));

        if ($maximumLength === 0) {
            return 0.0;
        }

        $allowedDistance = (int) floor($threshold * $maximumLength);
        $oldLength = count($oldWords);
        $newLength = count($newWords);

        if (abs($oldLength - $newLength) > $allowedDistance) {
            return ($allowedDistance + 1) / $maximumLength;
        }

        $previous = [];
        for ($column = 0; $column <= min($newLength, $allowedDistance); $column++) {
            $previous[$column] = $column;
        }

        for ($row = 1; $row <= $oldLength; $row++) {
            $start = max(0, $row - $allowedDistance);
            $end = min($newLength, $row + $allowedDistance);
            $current = [];

            if ($start === 0) {
                $current[0] = $row;
            }

            $minimum = $current[0] ?? PHP_INT_MAX;
            for ($column = max(1, $start); $column <= $end; $column++) {
                $current[$column] = min(
                    ($previous[$column] ?? PHP_INT_MAX) + 1,
                    ($current[$column - 1] ?? PHP_INT_MAX) + 1,
                    ($previous[$column - 1] ?? PHP_INT_MAX)
                        + ($oldWords[$row - 1] === $newWords[$column - 1] ? 0 : 1),
                );
                $minimum = min($minimum, $current[$column]);
            }

            if ($minimum > $allowedDistance) {
                return ($allowedDistance + 1) / $maximumLength;
            }

            $previous = $current;
        }

        $distance = $previous[$newLength] ?? ($allowedDistance + 1);

        return min($distance, $allowedDistance + 1) / $maximumLength;
    }

    /**
     * @return list<string>
     */
    private function tokens(string $text): array
    {
        $tokens = preg_split('/[^\p{L}\p{N}]+/u', mb_strtolower($text), -1, PREG_SPLIT_NO_EMPTY);

        return is_array($tokens) ? $tokens : [];
    }

    /**
     * @return array<string, int>
     */
    private function tokenCounts(string $text): array
    {
        return array_count_values($this->tokens($text));
    }
}
