<?php

use App\Support\Slug\BanglaTransliterator;

it('matches the Bangla slug transliteration fixture', function (): void {
    $cases = json_decode(
        file_get_contents(dirname(__DIR__, 3).'/fixtures/bangla-slugs.json'),
        true,
        512,
        JSON_THROW_ON_ERROR,
    );
    $transliterator = new BanglaTransliterator;

    foreach ($cases as $case) {
        expect($transliterator->transliterate($case['title']))->toBe($case['slug']);
    }
});

it('normalizes punctuation and caps slugs at eighty ASCII characters', function (): void {
    $transliterator = new BanglaTransliterator;

    expect($transliterator->transliterate('ঢাকা / বাংলা'))
        ->toBe('dhaka-bangla')
        ->and(strlen($transliterator->transliterate(str_repeat('a', 100))))
        ->toBe(80);
});
