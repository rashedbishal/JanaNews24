<?php

use App\Domains\Settings\Models\SiteSetting;
use App\Support\Bangla\BanglaFormatter;
use App\Support\Bangla\BongabdoCalendar;
use Carbon\CarbonImmutable;
use Database\Seeders\SiteSettingSeeder;

/**
 * @return array{
 *   now: string,
 *   day_periods: list<array{label: string, start: string, end: string}>,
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
    } finally {
        CarbonImmutable::setTestNow();
    }
});

it('reads day-period ranges from the site setting', function (): void {
    $this->seed(SiteSettingSeeder::class);

    $setting = SiteSetting::query()
        ->where('setting_key', 'display.day_periods')
        ->firstOrFail();
    $setting->setting_value = [
        ['label' => 'বিশেষ সময়', 'start' => '00:00', 'end' => '23:59'],
    ];
    $setting->save();

    expect(app(BanglaFormatter::class)->time(
        CarbonImmutable::parse('2026-12-10T08:30:00Z'),
    ))->toBe('বিশেষ সময় ২:৩০ মিনিট');
});
