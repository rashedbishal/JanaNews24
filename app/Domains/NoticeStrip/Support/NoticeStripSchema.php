<?php

namespace App\Domains\NoticeStrip\Support;

use App\Support\TipTap\TipTapPlainText;
use InvalidArgumentException;

class NoticeStripSchema
{
    public const TEXT_MIN = 1;

    public const TEXT_MAX = 300;

    /**
     * @param  array<string, mixed>  $document
     */
    public function validate(array $document): void
    {
        $this->assertKeys($document, ['type', 'content'], 'document');

        if (($document['type'] ?? null) !== 'doc' || ! is_array($document['content'] ?? null)) {
            throw new InvalidArgumentException(__('requests.notice_strip.document_invalid'));
        }

        if (count($document['content']) !== 1 || ! is_array($document['content'][0])) {
            throw new InvalidArgumentException(__('requests.notice_strip.paragraph_invalid'));
        }

        $paragraph = $document['content'][0];
        $this->assertKeys($paragraph, ['type', 'content'], 'paragraph');

        if (($paragraph['type'] ?? null) !== 'paragraph' || ! is_array($paragraph['content'] ?? null)) {
            throw new InvalidArgumentException(__('requests.notice_strip.paragraph_invalid'));
        }

        foreach ($paragraph['content'] as $node) {
            if (! is_array($node)) {
                throw new InvalidArgumentException(__('requests.notice_strip.inline_invalid'));
            }

            $this->validateTextNode($node);
        }

        $plainText = trim(TipTapPlainText::extract($document));

        $length = mb_strlen($plainText);

        if ($length < self::TEXT_MIN || $length > self::TEXT_MAX) {
            throw new InvalidArgumentException(__('requests.notice_strip.text_length', [
                'min' => self::TEXT_MIN,
                'max' => self::TEXT_MAX,
            ]));
        }
    }

    /**
     * @param  array<string, mixed>  $node
     */
    private function validateTextNode(array $node): void
    {
        $this->assertKeys($node, ['type', 'text', 'marks'], 'text node');

        if (($node['type'] ?? null) !== 'text' || ! is_string($node['text'] ?? null)) {
            throw new InvalidArgumentException(__('requests.notice_strip.text_only'));
        }

        if (! array_key_exists('marks', $node)) {
            return;
        }

        if (! is_array($node['marks'])) {
            throw new InvalidArgumentException(__('requests.notice_strip.marks_invalid'));
        }

        foreach ($node['marks'] as $mark) {
            if (! is_array($mark) || ! is_string($mark['type'] ?? null)) {
                throw new InvalidArgumentException(__('requests.notice_strip.mark_invalid'));
            }

            $type = $mark['type'];
            if (! in_array($type, ['bold', 'italic', 'underline', 'link'], true)) {
                throw new InvalidArgumentException(__('requests.notice_strip.mark_unsupported'));
            }

            if ($type !== 'link') {
                $this->assertKeys($mark, ['type'], 'mark');

                continue;
            }

            $this->assertKeys($mark, ['type', 'attrs'], 'mark');
            $attributes = $mark['attrs'] ?? null;

            if (! is_array($attributes)) {
                throw new InvalidArgumentException(__('requests.notice_strip.link_url_required'));
            }

            $this->assertKeys($attributes, ['href', 'target', 'rel', 'class'], 'link attribute');
            $href = $attributes['href'] ?? null;

            if (! is_string($href) || ! $this->isSafeLink($href)) {
                throw new InvalidArgumentException(__('requests.notice_strip.link_url_unsafe'));
            }

            foreach (['target', 'rel', 'class'] as $optionalAttribute) {
                if (
                    isset($attributes[$optionalAttribute])
                    && ! is_string($attributes[$optionalAttribute])
                ) {
                    throw new InvalidArgumentException(__('requests.notice_strip.link_attributes_text'));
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
                throw new InvalidArgumentException(__('requests.notice_strip.field_unsupported', [
                    'label' => $label,
                ]));
            }
        }
    }
}
