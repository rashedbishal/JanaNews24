<?php

namespace App\Support\TipTap;

class TipTapPlainText
{
    /**
     * @param  array<string, mixed>  $doc
     */
    public static function extract(array $doc): string
    {
        $content = $doc['content'] ?? [];

        if (! is_array($content)) {
            return '';
        }

        return implode("\n", array_map(
            static fn (mixed $node): string => is_array($node) ? self::nodeText($node) : '',
            $content,
        ));
    }

    /**
     * @param  array<string, mixed>  $node
     */
    private static function nodeText(array $node): string
    {
        $type = $node['type'] ?? null;
        $attributes = is_array($node['attrs'] ?? null) ? $node['attrs'] : [];

        if ($type === 'text') {
            return is_string($node['text'] ?? null) ? $node['text'] : '';
        }

        if ($type === 'hardBreak') {
            return "\n";
        }

        if ($type === 'image') {
            return is_string($attributes['caption'] ?? null) ? $attributes['caption'] : '';
        }

        if ($type === 'videoEmbed') {
            return is_string($attributes['caption'] ?? null) ? $attributes['caption'] : '';
        }

        if ($type === 'relatedLink') {
            return is_string($attributes['title'] ?? null) ? $attributes['title'] : '';
        }

        $content = $node['content'] ?? [];

        if (! is_array($content)) {
            return '';
        }

        $children = array_map(
            static fn (mixed $child): string => is_array($child) ? self::nodeText($child) : '',
            $content,
        );

        return implode(
            in_array($type, ['doc', 'blockquote', 'bulletList', 'orderedList', 'listItem'], true)
                ? "\n"
                : '',
            $children,
        );
    }
}
