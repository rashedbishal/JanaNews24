<?php

use App\Domains\Settings\Models\SiteSetting;
use App\Domains\Settings\Services\PublicSiteSettings;
use App\Support\Bangla\BanglaFormatter;
use App\Support\Bangla\BongabdoCalendar;
use Carbon\CarbonImmutable;
use Database\Seeders\SiteSettingSeeder;
use Illuminate\Support\Facades\Cache;

/**
 * @return array{
 *   now: string,
 *   day_periods: list<array{label: string, start: string, end: string}>,
 *   english_numeral_examples: array{
 *     date: array{utc: string, expected: string},
 *     time: array{utc: string, expected: string},
 *     date_time: array{utc: string, expected: string},
 *     bongabdo: array{utc: string, expected: string},
 *     relative: array{utc: string, expected: string},
 *     digits: array{value: string, expected: string},
 *     currency: array{amount: float, expected: string},
 *     weekday: array{utc: string, expected: string}
 *   },
 *   timestamps: list<array{
 *     utc: string,
 *     date: string,
 *     time: string,
 *     bongabdo: string,
 *     relative?: string
 *   }>,
 *   digit_cases: list<array{value: string, expected: string}>,
 *   currency_cases: list<array{amount: float, expected: string}>,
 *   weekday_cases: list<array{utc: string, expected: string}>
 * }
 */
function banglaDateFixture(): array
{
    $contents = file_get_contents(base_path('tests/fixtures/bangla-dates.json'));

    if ($contents === false) {
        throw new RuntimeException('Could not read the shared Bangla date fixture.');
    }

    /** @var array{
     *   now: string,
     *   day_periods: list<array{label: string, start: string, end: string}>,
     *   english_numeral_examples: array{
     *     date: array{utc: string, expected: string},
     *     time: array{utc: string, expected: string},
     *     date_time: array{utc: string, expected: string},
     *     bongabdo: array{utc: string, expected: string},
     *     relative: array{utc: string, expected: string},
     *     digits: array{value: string, expected: string},
     *     currency: array{amount: float, expected: string},
     *     weekday: array{utc: string, expected: string}
     *   },
     *   timestamps: list<array{
     *     utc: string,
     *     date: string,
     *     time: string,
     *     bongabdo: string,
     *     relative?: string
     *   }>,
     *   digit_cases: list<array{value: string, expected: string}>,
     *   currency_cases: list<array{amount: float, expected: string}>,
     *   weekday_cases: list<array{utc: string, expected: string}>
     * } $fixture
     */
    $fixture = json_decode($contents, true, 512, JSON_THROW_ON_ERROR);

    return $fixture;
}

it('formats Bangla dates, times, relative values, currency and Bongabdo from the shared fixture', function (): void {
    $fixture = banglaDateFixture();
    $this->seed(SiteSettingSeeder::class);
    $formatter = app(BanglaFormatter::class);
    $calendar = app(BongabdoCalendar::class);
    CarbonImmutable::setTestNow(CarbonImmutable::parse($fixture['now']));

    try {
        foreach ($fixture['timestamps'] as $timestamp) {
            $utc = CarbonImmutable::parse($timestamp['utc']);

            expect($formatter->date($utc))->toBe($timestamp['date'])
                ->and($formatter->time($utc))->toBe($timestamp['time'])
                ->and($calendar->format($utc))->toBe($timestamp['bongabdo']);

            if (isset($timestamp['relative'])) {
                expect($formatter->relative($utc))->toBe($timestamp['relative']);
            }
        }

        foreach ($fixture['digit_cases'] as $case) {
            expect($formatter->digits($case['value']))->toBe($case['expected']);
        }

        foreach ($fixture['currency_cases'] as $case) {
            expect($formatter->currency($case['amount']))->toBe($case['expected']);
        }

        foreach ($fixture['weekday_cases'] as $case) {
            expect($formatter->date(CarbonImmutable::parse($case['utc']), 'l'))
                ->toBe($case['expected']);
        }

        expect($formatter->date(
            CarbonImmutable::parse('2026-12-10T08:30:00Z'),
            'l, d F Y',
        ))->toBe('বৃহস্পতিবার, ১০ ডিসেম্বর ২০২৬');

        $english = $fixture['english_numeral_examples'];
        $numerals = SiteSetting::query()->where('setting_key', 'display.numerals')->firstOrFail();
        $numerals->setting_value = 'en';
        $numerals->save();
        Cache::forget(PublicSiteSettings::CACHE_KEY);

        expect($formatter->date(CarbonImmutable::parse($english['date']['utc'])))
            ->toBe($english['date']['expected'])
            ->and($formatter->time(CarbonImmutable::parse($english['time']['utc'])))
            ->toBe($english['time']['expected'])
            ->and($formatter->date(
                CarbonImmutable::parse($english['weekday']['utc']),
                'l',
            ))->toBe($english['weekday']['expected'])
            ->and($formatter->relative(CarbonImmutable::parse($english['relative']['utc'])))
            ->toBe($english['relative']['expected'])
            ->and($calendar->format(CarbonImmutable::parse($english['bongabdo']['utc'])))
            ->toBe($english['bongabdo']['expected'])
            ->and($formatter->digits($english['digits']['value']))
            ->toBe($english['digits']['expected'])
            ->and($formatter->currency($english['currency']['amount']))
            ->toBe($english['currency']['expected']);
    } finally {
        CarbonImmutable::setTestNow();
    }
});

it('uses the configured day-period ranges', function (): void {
    $this->seed(SiteSettingSeeder::class);

    expect(app(BanglaFormatter::class)->dayPeriods())
        ->toBe(config('jananews.day_periods'));
});
