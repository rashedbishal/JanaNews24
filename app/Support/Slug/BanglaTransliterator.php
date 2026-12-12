<?php

namespace App\Support\Slug;

use Illuminate\Support\Str;

class BanglaTransliterator
{
    /**
     * @var array<string, string>
     */
    private const VOWELS = [
        'অ' => 'o',
        'আ' => 'a',
        'ই' => 'i',
        'ঈ' => 'i',
        'উ' => 'u',
        'ঊ' => 'u',
        'ঋ' => 'ri',
        'এ' => 'e',
        'ঐ' => 'oi',
        'ও' => 'o',
        'ঔ' => 'ou',
    ];

    /**
     * @var array<string, string>
     */
    private const VOWEL_SIGNS = [
        'া' => 'a',
        'ি' => 'i',
        'ী' => 'i',
        'ু' => 'u',
        'ূ' => 'u',
        'ৃ' => 'ri',
        'ে' => 'e',
        'ৈ' => 'oi',
        'ো' => 'o',
        'ৌ' => 'ou',
    ];

    /**
     * @var array<string, string>
     */
    private const CONSONANTS = [
        'ক' => 'k',
        'খ' => 'kh',
        'গ' => 'g',
        'ঘ' => 'gh',
        'ঙ' => 'ng',
        'চ' => 'ch',
        'ছ' => 'chh',
        'জ' => 'j',
        'ঝ' => 'jh',
        'ঞ' => 'ny',
        'ট' => 't',
        'ঠ' => 'th',
        'ড' => 'd',
        'ঢ' => 'dh',
        'ণ' => 'n',
        'ত' => 't',
        'থ' => 'th',
        'দ' => 'd',
        'ধ' => 'dh',
        'ন' => 'n',
        'প' => 'p',
        'ফ' => 'ph',
        'ব' => 'b',
        'ভ' => 'bh',
        'ম' => 'm',
        'য' => 'j',
        'র' => 'r',
        'ল' => 'l',
        'শ' => 'sh',
        'ষ' => 'sh',
        'স' => 's',
        'হ' => 'h',
        'ড়' => 'r',
        'ঢ়' => 'rh',
        'য়' => 'y',
        'ৎ' => 't',
    ];

    /**
     * @var array<string, string>
     */
    private const CONJUNCTS = [
        'ক্ষ' => 'ksh',
        'জ্ঞ' => 'jn',
        'ঙ্ক' => 'nk',
        'ঙ্গ' => 'ng',
        'ঞ্চ' => 'nch',
        'ঞ্জ' => 'nj',
        'ট্ট' => 'tt',
        'ণ্ড' => 'nd',
        'ত্ত' => 'tt',
        'ত্র' => 'tr',
        'দ্ব' => 'db',
        'দ্ধ' => 'ddh',
        'ন্দ' => 'nd',
        'ন্ধ' => 'ndh',
        'ন্ত' => 'nt',
        'প্ন' => 'pn',
        'প্র' => 'pr',
        'ব্র' => 'br',
        'ম্ভ' => 'mbh',
        'স্ত্র' => 'str',
        'স্থ' => 'sth',
        'স্ক' => 'sk',
        'ষ্ট' => 'sht',
        'শ্র' => 'shr',
        'হ্ম' => 'hm',
        'হ্ন' => 'hn',
    ];

    /**
     * @var array<string, string>
     */
    private const DIACRITICS = [
        'ঁ' => 'n',
        'ং' => 'ng',
        'ঃ' => 'h',
    ];

    /**
     * @var array<string, string>
     */
    private const DIGITS = [
        '০' => '0',
        '১' => '1',
        '২' => '2',
        '৩' => '3',
        '৪' => '4',
        '৫' => '5',
        '৬' => '6',
        '৭' => '7',
        '৮' => '8',
        '৯' => '9',
    ];

    public function transliterate(string $value): string
    {
        $characters = preg_split('//u', Str::lower($value), -1, PREG_SPLIT_NO_EMPTY);

        if ($characters === false) {
            return '';
        }

        $latin = '';
        $length = count($characters);

        for ($index = 0; $index < $length; $index++) {
            $character = $characters[$index];
            $next = $characters[$index + 1] ?? null;

            if ($next === '়' && isset(self::CONSONANTS[$character.'়'])) {
                $character .= '়';
                $index++;
                $next = $characters[$index + 1] ?? null;
            }

            if (isset(self::VOWELS[$character])) {
                $latin .= self::VOWELS[$character];

                continue;
            }

            if (isset(self::CONSONANTS[$character])) {
                $conjunct = $this->conjunctAt($characters, $index);

                if ($conjunct !== null) {
                    [$romanized, $charactersConsumed] = $conjunct;
                    $latin .= $romanized;
                    $index += $charactersConsumed - 1;

                    continue;
                }

                $latin .= self::CONSONANTS[$character];

                if ($next === '্') {
                    $index++;

                    continue;
                }

                if ($next !== null && isset(self::VOWEL_SIGNS[$next])) {
                    $latin .= self::VOWEL_SIGNS[$next];
                    $index++;

                    continue;
                }

                if (
                    $next !== null
                    && (isset(self::CONSONANTS[$next]) || isset(self::DIACRITICS[$next]) || isset(self::VOWELS[$next]))
                ) {
                    $latin .= 'o';
                }

                continue;
            }

            if (isset(self::VOWEL_SIGNS[$character])) {
                $latin .= self::VOWEL_SIGNS[$character];

                continue;
            }

            if (isset(self::DIACRITICS[$character])) {
                $latin .= self::DIACRITICS[$character];

                continue;
            }

            if (isset(self::DIGITS[$character])) {
                $latin .= self::DIGITS[$character];

                continue;
            }

            if (preg_match('/[a-z0-9]/', $character) === 1) {
                $latin .= $character;
            } elseif (in_array($character, ['‌', '‍'], true)) {
                continue;
            } else {
                $latin .= '-';
            }
        }

        $slug = preg_replace('/[^a-z0-9]+/', '-', $latin) ?? '';
        $slug = trim($slug, '-');

        return rtrim(substr($slug, 0, 80), '-');
    }

    /**
     * @param  list<string>  $characters
     * @return array{string, int}|null
     */
    private function conjunctAt(array $characters, int $index): ?array
    {
        $secondConsonant = $characters[$index + 2] ?? null;

        if (($characters[$index + 1] ?? null) !== '্' || $secondConsonant === null) {
            return null;
        }

        if (! isset(self::CONSONANTS[$secondConsonant])) {
            return null;
        }

        $conjunct = $characters[$index].'্'.$secondConsonant;

        if (isset(self::CONJUNCTS[$conjunct])) {
            return [self::CONJUNCTS[$conjunct], 3];
        }

        return [self::CONSONANTS[$characters[$index]].self::CONSONANTS[$secondConsonant], 3];
    }
}
