<?php

namespace App\Support\TipTap;

class TipTapReferences
{
    /**
     * @param  array<string, mixed>  $doc
     * @return array{media_ids: list<int>, external_video_ids: list<int>}
     */
    public static function extract(array $doc): array
    {
        $mediaIds = [];
        $externalVideoIds = [];
        self::collect($doc, $mediaIds, $externalVideoIds);

        return [
            'media_ids' => array_values(array_unique($mediaIds)),
            'external_video_ids' => array_values(array_unique($externalVideoIds)),
        ];
    }

    /**
     * @param  array<string, mixed>  $node
     * @param  list<int>  $mediaIds
     * @param  list<int>  $externalVideoIds
     */
    private static function collect(array $node, array &$mediaIds, array &$externalVideoIds): void
    {
        $type = $node['type'] ?? null;
        $attributes = is_array($node['attrs'] ?? null) ? $node['attrs'] : [];

        if ($type === 'image' && is_int($attributes['mediaId'] ?? null) && $attributes['mediaId'] > 0) {
            $mediaIds[] = $attributes['mediaId'];
        }

        if (
            $type === 'videoEmbed'
            && is_int($attributes['externalVideoId'] ?? null)
            && $attributes['externalVideoId'] > 0
        ) {
            $externalVideoIds[] = $attributes['externalVideoId'];
        }

        $content = $node['content'] ?? [];

        if (! is_array($content)) {
            return;
        }

        foreach ($content as $child) {
            if (is_array($child)) {
                self::collect($child, $mediaIds, $externalVideoIds);
            }
        }
    }
}
