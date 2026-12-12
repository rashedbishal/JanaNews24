<?php

namespace App\Support\TipTap;

use InvalidArgumentException;

class TipTapSchema
{
    /**
     * @var array<string, list<string>>
     */
    private const NODE_ATTRIBUTES = [
        'doc' => [],
        'paragraph' => [],
        'text' => [],
        'heading' => ['level'],
        'bulletList' => [],
        'orderedList' => ['start', 'type'],
        'listItem' => [],
        'blockquote' => [],
        'hardBreak' => [],
        'image' => ['mediaId', 'src', 'alt', 'caption', 'credit'],
        'videoEmbed' => ['externalVideoId', 'provider', 'providerVideoId', 'caption'],
        'relatedLink' => ['articleId', 'title'],
    ];

    /**
     * @var array<string, list<string>>
     */
    private const MARK_ATTRIBUTES = [
        'bold' => [],
        'italic' => [],
        'link' => ['href', 'target', 'rel', 'class'],
    ];

    /**
     * @param  array<string, mixed>  $doc
     */
    public function validate(array $doc): void
    {
        if (($doc['type'] ?? null) !== 'doc') {
            throw new InvalidArgumentException('TipTap content must have a doc root node.');
        }

        $this->validateNode($doc);
    }

    /**
     * @param  array<string, mixed>  $node
     */
    private function validateNode(array $node): void
    {
        $type = $node['type'] ?? null;

        if (! is_string($type) || ! array_key_exists($type, self::NODE_ATTRIBUTES)) {
            throw new InvalidArgumentException('TipTap content contains an unknown node.');
        }

        $this->assertKeys($node, ['type', 'attrs', 'content', 'text', 'marks'], 'node');

        $attributes = $node['attrs'] ?? [];

        if (! is_array($attributes)) {
            throw new InvalidArgumentException("TipTap node [{$type}] has invalid attributes.");
        }

        $this->assertKeys(
            $attributes,
            self::NODE_ATTRIBUTES[$type],
            "attributes for node [{$type}]",
        );
        $this->validateNodeAttributes($type, $attributes);

        if ($type === 'text') {
            if (! is_string($node['text'] ?? null)) {
                throw new InvalidArgumentException('TipTap text nodes must contain text.');
            }
        } elseif (array_key_exists('text', $node)) {
            throw new InvalidArgumentException("TipTap node [{$type}] cannot contain text.");
        }

        if (array_key_exists('content', $node)) {
            if (! is_array($node['content'])) {
                throw new InvalidArgumentException("TipTap node [{$type}] has invalid content.");
            }

            foreach ($node['content'] as $child) {
                if (! is_array($child)) {
                    throw new InvalidArgumentException('TipTap content contains an invalid child node.');
                }

                $this->validateNode($child);
            }
        }

        if (array_key_exists('marks', $node)) {
            if (! is_array($node['marks'])) {
                throw new InvalidArgumentException("TipTap node [{$type}] has invalid marks.");
            }

            foreach ($node['marks'] as $mark) {
                if (! is_array($mark)) {
                    throw new InvalidArgumentException('TipTap content contains an invalid mark.');
                }

                $this->validateMark($mark);
            }
        }
    }

    /**
     * @param  array<string, mixed>  $mark
     */
    private function validateMark(array $mark): void
    {
        $type = $mark['type'] ?? null;

        if (! is_string($type) || ! array_key_exists($type, self::MARK_ATTRIBUTES)) {
            throw new InvalidArgumentException('TipTap content contains an unknown mark.');
        }

        $this->assertKeys($mark, ['type', 'attrs'], 'mark');
        $attributes = $mark['attrs'] ?? [];

        if (! is_array($attributes)) {
            throw new InvalidArgumentException("TipTap mark [{$type}] has invalid attributes.");
        }

        $this->assertKeys(
            $attributes,
            self::MARK_ATTRIBUTES[$type],
            "attributes for mark [{$type}]",
        );

        if ($type === 'link') {
            $href = $attributes['href'] ?? null;

            if (! is_string($href) || ! $this->isSafeUrl($href)) {
                throw new InvalidArgumentException('TipTap links must use a safe URL.');
            }

            foreach (['target', 'rel', 'class'] as $attribute) {
                if (
                    isset($attributes[$attribute])
                    && ! is_string($attributes[$attribute])
                ) {
                    throw new InvalidArgumentException("TipTap link attribute [{$attribute}] must be text.");
                }
            }
        }
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    private function validateNodeAttributes(string $type, array $attributes): void
    {
        if ($type === 'heading') {
            $level = $attributes['level'] ?? null;

            if (! in_array($level, [2, 3, 4], true)) {
                throw new InvalidArgumentException('TipTap headings must use levels 2 through 4.');
            }
        }

        if ($type === 'orderedList' && isset($attributes['start']) && ! is_int($attributes['start'])) {
            throw new InvalidArgumentException('TipTap ordered-list start must be an integer.');
        }

        if ($type === 'orderedList' && isset($attributes['type']) && ! is_string($attributes['type'])) {
            throw new InvalidArgumentException('TipTap ordered-list type must be text.');
        }

        if ($type === 'image') {
            $mediaId = $attributes['mediaId'] ?? null;
            $src = $attributes['src'] ?? null;

            if (! is_int($mediaId) || $mediaId < 1 || ! is_string($src) || ! $this->isSafeUrl($src, true)) {
                throw new InvalidArgumentException('TipTap images must reference valid media.');
            }

            $this->assertNullableStrings($attributes, ['alt', 'caption', 'credit']);
        }

        if ($type === 'videoEmbed') {
            if (
                ! is_int($attributes['externalVideoId'] ?? null)
                || $attributes['externalVideoId'] < 1
                || ! in_array($attributes['provider'] ?? null, ['youtube', 'facebook'], true)
                || ! is_string($attributes['providerVideoId'] ?? null)
                || $attributes['providerVideoId'] === ''
            ) {
                throw new InvalidArgumentException('TipTap video embeds must reference a supported video.');
            }

            $this->assertNullableStrings($attributes, ['caption']);
        }

        if ($type === 'relatedLink') {
            if (
                ! is_int($attributes['articleId'] ?? null)
                || $attributes['articleId'] < 1
                || ! is_string($attributes['title'] ?? null)
                || trim($attributes['title']) === ''
            ) {
                throw new InvalidArgumentException('TipTap related links must reference an article and title.');
            }
        }
    }

    /**
     * @param  array<string, mixed>  $attributes
     * @param  list<string>  $keys
     */
    private function assertNullableStrings(array $attributes, array $keys): void
    {
        foreach ($keys as $key) {
            if (isset($attributes[$key]) && ! is_string($attributes[$key])) {
                throw new InvalidArgumentException("TipTap attribute [{$key}] must be text.");
            }
        }
    }

    private function isSafeUrl(string $url, bool $allowRelativeMediaPath = false): bool
    {
        $url = trim($url);

        if ($url === '' || preg_match('/[\x00-\x20\x7f]/', $url) === 1) {
            return false;
        }

        if ($allowRelativeMediaPath && str_starts_with($url, '/') && ! str_starts_with($url, '//')) {
            return true;
        }

        $scheme = strtolower((string) parse_url($url, PHP_URL_SCHEME));

        return in_array($scheme, $allowRelativeMediaPath ? ['http', 'https'] : ['http', 'https', 'mailto'], true);
    }

    /**
     * @param  array<array-key, mixed>  $values
     * @param  list<string>  $allowed
     */
    private function assertKeys(array $values, array $allowed, string $label): void
    {
        foreach (array_keys($values) as $key) {
            if (! is_string($key) || ! in_array($key, $allowed, true)) {
                throw new InvalidArgumentException("TipTap content contains an unsupported {$label} field.");
            }
        }
    }
}
