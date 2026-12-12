<?php

use App\Support\TipTap\TipTapPlainText;
use App\Support\TipTap\TipTapReferences;
use App\Support\TipTap\TipTapSchema;

it('validates the shared TipTap article fixture and extracts its text and references', function (): void {
    $fixture = json_decode(
        file_get_contents(dirname(__DIR__, 3).'/fixtures/tiptap-article.json'),
        true,
        512,
        JSON_THROW_ON_ERROR,
    );

    (new TipTapSchema)->validate($fixture['body']);

    expect(TipTapPlainText::extract($fixture['body']))->toBe($fixture['plain_text'])
        ->and(TipTapReferences::extract($fixture['body']))->toBe($fixture['references']);
});

it('rejects script-like nodes and unknown marks', function (): void {
    $schema = new TipTapSchema;

    $scriptDocument = [
        'type' => 'doc',
        'content' => [['type' => 'script', 'content' => []]],
    ];
    $unknownMarkDocument = [
        'type' => 'doc',
        'content' => [[
            'type' => 'paragraph',
            'content' => [[
                'type' => 'text',
                'text' => 'unsafe',
                'marks' => [['type' => 'highlight']],
            ]],
        ]],
    ];

    expect(fn () => $schema->validate($scriptDocument))
        ->toThrow(InvalidArgumentException::class)
        ->and(fn () => $schema->validate($unknownMarkDocument))
        ->toThrow(InvalidArgumentException::class);
});

it('rejects unsafe link protocols and unsupported node attributes', function (): void {
    $schema = new TipTapSchema;
    $javascriptLink = [
        'type' => 'doc',
        'content' => [[
            'type' => 'paragraph',
            'content' => [[
                'type' => 'text',
                'text' => 'unsafe',
                'marks' => [[
                    'type' => 'link',
                    'attrs' => ['href' => 'javascript:alert(1)'],
                ]],
            ]],
        ]],
    ];
    $unsupportedAttribute = [
        'type' => 'doc',
        'content' => [[
            'type' => 'paragraph',
            'attrs' => ['style' => 'color:red'],
        ]],
    ];

    expect(fn () => $schema->validate($javascriptLink))
        ->toThrow(InvalidArgumentException::class)
        ->and(fn () => $schema->validate($unsupportedAttribute))
        ->toThrow(InvalidArgumentException::class);
});

it('deduplicates referenced media ids while preserving their document order', function (): void {
    $doc = [
        'type' => 'doc',
        'content' => [
            [
                'type' => 'image',
                'attrs' => [
                    'mediaId' => 12,
                    'src' => '/media/first.webp',
                    'alt' => null,
                    'caption' => null,
                    'credit' => null,
                ],
            ],
            [
                'type' => 'image',
                'attrs' => [
                    'mediaId' => 12,
                    'src' => '/media/first.webp',
                    'alt' => null,
                    'caption' => null,
                    'credit' => null,
                ],
            ],
        ],
    ];

    expect(TipTapReferences::extract($doc))->toBe([
        'media_ids' => [12],
        'external_video_ids' => [],
    ]);
});
