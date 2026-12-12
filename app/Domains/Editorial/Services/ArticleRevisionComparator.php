<?php

namespace App\Domains\Editorial\Services;

use App\Domains\Editorial\Models\ArticleRevision;

class ArticleRevisionComparator
{
    /**
     * @return array{
     *     fields: array<string, array{from: mixed, to: mixed}>,
     *     snapshots: array<string, array{from: mixed, to: mixed}>,
     *     body: list<array{type: string, text: string}>
     * }
     */
    public function compare(ArticleRevision $from, ArticleRevision $to): array
    {
        $fields = [];
        foreach ([
            'title',
            'slug',
            'subtitle',
            'summary',
            'meta_title',
            'meta_description',
            'canonical_url',
            'category_id',
            'is_sponsored',
            'sponsor_name',
        ] as $field) {
            if ($from->{$field} !== $to->{$field}) {
                $fields[$field] = ['from' => $from->{$field}, 'to' => $to->{$field}];
            }
        }

        $snapshots = [];
        foreach (['categories_snapshot', 'tags_snapshot', 'authors_snapshot'] as $field) {
            $oldValue = $from->{$field} ?? [];
            $newValue = $to->{$field} ?? [];
            if ($oldValue !== $newValue) {
                $snapshots[$field] = ['from' => $oldValue, 'to' => $newValue];
            }
        }

        return [
            'fields' => $fields,
            'snapshots' => $snapshots,
            'body' => $this->wordDiff($from->body_plain_text ?? '', $to->body_plain_text ?? ''),
        ];
    }

    /**
     * @return list<array{type: string, text: string}>
     */
    private function wordDiff(string $from, string $to): array
    {
        $oldTokens = $this->diffTokens($from);
        $newTokens = $this->diffTokens($to);
        $prefix = [];

        while ($oldTokens !== [] && $newTokens !== [] && $oldTokens[0] === $newTokens[0]) {
            $prefix[] = array_shift($oldTokens);
            array_shift($newTokens);
        }

        $suffix = [];
        while ($oldTokens !== [] && $newTokens !== [] && end($oldTokens) === end($newTokens)) {
            array_unshift($suffix, array_pop($oldTokens));
            array_pop($newTokens);
        }

        $segments = [];
        foreach ($prefix as $token) {
            $this->appendSegment($segments, 'equal', $token);
        }

        if (count($oldTokens) * count($newTokens) > 100_000) {
            foreach ($oldTokens as $token) {
                $this->appendSegment($segments, 'removed', $token);
            }
            foreach ($newTokens as $token) {
                $this->appendSegment($segments, 'added', $token);
            }
        } else {
            $rows = count($oldTokens);
            $columns = count($newTokens);
            $lcs = array_fill(0, $rows + 1, []);
            for ($row = $rows; $row >= 0; $row--) {
                $lcs[$row] = array_fill(0, $columns + 1, 0);
            }

            for ($row = $rows - 1; $row >= 0; $row--) {
                for ($column = $columns - 1; $column >= 0; $column--) {
                    $lcs[$row][$column] = $oldTokens[$row] === $newTokens[$column]
                        ? 1 + $lcs[$row + 1][$column + 1]
                        : max($lcs[$row + 1][$column], $lcs[$row][$column + 1]);
                }
            }

            $row = 0;
            $column = 0;
            while ($row < $rows || $column < $columns) {
                if ($row < $rows && $column < $columns && $oldTokens[$row] === $newTokens[$column]) {
                    $this->appendSegment($segments, 'equal', $oldTokens[$row]);
                    $row++;
                    $column++;
                } elseif ($column < $columns && (
                    $row >= $rows || $lcs[$row][$column + 1] >= $lcs[$row + 1][$column]
                )) {
                    $this->appendSegment($segments, 'added', $newTokens[$column]);
                    $column++;
                } else {
                    $this->appendSegment($segments, 'removed', $oldTokens[$row]);
                    $row++;
                }
            }
        }

        foreach ($suffix as $token) {
            $this->appendSegment($segments, 'equal', $token);
        }

        return $segments;
    }

    /**
     * @return list<string>
     */
    private function diffTokens(string $text): array
    {
        $tokens = preg_split('/(\s+|[^\p{L}\p{N}\s])/u', $text, -1, PREG_SPLIT_DELIM_CAPTURE | PREG_SPLIT_NO_EMPTY);

        return is_array($tokens) ? $tokens : [];
    }

    /**
     * @param  list<array{type: string, text: string}>  $segments
     */
    private function appendSegment(array &$segments, string $type, string $token): void
    {
        $lastIndex = array_key_last($segments);
        if ($lastIndex !== null && $segments[$lastIndex]['type'] === $type) {
            $segments[$lastIndex]['text'] .= $token;

            return;
        }

        $segments[] = ['type' => $type, 'text' => $token];
    }
}
