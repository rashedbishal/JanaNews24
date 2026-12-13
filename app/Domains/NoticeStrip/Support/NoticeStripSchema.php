<?php

namespace App\Domains\NoticeStrip\Support;

use App\Support\TipTap\TipTapPlainText;
use InvalidArgumentException;

class NoticeStripSchema
{
    /**
     * @param  array<string, mixed>  $document
     */
    public function validate(array $document): void
    {
        $this->assertKeys($document, ['type', 'content'], 'document');

        if (($document['type'] ?? null) !== 'doc' || ! is_array($document['content'] ?? null)) {
            throw new InvalidArgumentException('Notice content must be a TipTap document.');
        }

        if (count($document['content']) !== 1 || ! is_array($document['content'][0])) {
            throw new InvalidArgumentException('Notice content must contain exactly one paragraph.');
        }

        $paragraph = $document['content'][0];
        $this->assertKeys($paragraph, ['type', 'content'], 'paragraph');

        if (($paragraph['type'] ?? null) !== 'paragraph' || ! is_array($paragraph['content'] ?? null)) {
            throw new InvalidArgumentException('Notice content must contain exactly one paragraph.');
        }

        foreach ($paragraph['content'] as $node) {
            if (! is_array($node)) {
                throw new InvalidArgumentException('Notice content contains an invalid inline node.');
            }

            $this->validateTextNode($node);
        }

        $plainText = trim(TipTapPlainText::extract($document));

        if ($plainText === '' || mb_strlen($plainText) > 300) {
            throw new InvalidArgumentException('Notice text must contain between 1 and 300 characters.');
        }
    }

    /**
     * @param  array<string, mixed>  $node
     */
    private function validateTextNode(array $node): void
    {
        $this->assertKeys($node, ['type', 'text', 'marks'], 'text node');

        if (($node['type'] ?? null) !== 'text' || ! is_string($node['text'] ?? null)) {
            throw new InvalidArgumentException('Notice content may contain text only.');
        }

        if (! array_key_exists('marks', $node)) {
            return;
        }

        if (! is_array($node['marks'])) {
            throw new InvalidArgumentException('Notice text marks must be an array.');
        }

        foreach ($node['marks'] as $mark) {
            if (! is_array($mark) || ! is_string($mark['type'] ?? null)) {
                throw new InvalidArgumentException('Notice content contains an invalid mark.');
            }

            $type = $mark['type'];
            if (! in_array($type, ['bold', 'italic', 'underline', 'link'], true)) {
                throw new InvalidArgumentException('Notice content contains an unsupported mark.');
            }

            if ($type !== 'link') {
                $this->assertKeys($mark, ['type'], 'mark');

                continue;
            }

            $this->assertKeys($mark, ['type', 'attrs'], 'mark');
            $attributes = $mark['attrs'] ?? null;

            if (! is_array($attributes)) {
                throw new InvalidArgumentException('Notice links must contain a URL.');
            }

            $this->assertKeys($attributes, ['href', 'target', 'rel', 'class'], 'link attribute');
            $href = $attributes['href'] ?? null;

            if (! is_string($href) || ! $this->isSafeLink($href)) {
                throw new InvalidArgumentException('Notice links must use http, https or mailto.');
            }

            foreach (['target', 'rel', 'class'] as $optionalAttribute) {
                if (
                    isset($attributes[$optionalAttribute])
                    && ! is_string($attributes[$optionalAttribute])
                ) {
                    throw new InvalidArgumentException('Notice link attributes must be text.');
                }
            }
        }
    }

    private function isSafeLink(string $href): bool
    {
        if ($href === '' || preg_match('/[\x00-\x20\x7f]/', $href) === 1) {
            return false;
        }

        return in_array(strtolower((string) parse_url($href, PHP_URL_SCHEME)), ['http', 'https', 'mailto'], true);
    }

    /**
     * @param  array<array-key, mixed>  $values
     * @param  list<string>  $allowed
     */
    private function assertKeys(array $values, array $allowed, string $label): void
    {
        foreach (array_keys($values) as $key) {
            if (! is_string($key) || ! in_array($key, $allowed, true)) {
                throw new InvalidArgumentException("Notice content contains an unsupported {$label} field.");
            }
        }
    }
}
