<?php

namespace App\Support\Bangla;

use App\Domains\Settings\Models\SiteSetting;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use InvalidArgumentException;
use UnexpectedValueException;

class BanglaFormatter
{
    private const TIMEZONE = 'Asia/Dhaka';

    /**
     * @var array<int, string>
     */
    private const MONTHS = [
        1 => 'জানুয়ারি',
        2 => 'ফেব্রুয়ারি',
        3 => 'মার্চ',
        4 => 'এপ্রিল',
        5 => 'মে',
        6 => 'জুন',
        7 => 'জুলাই',
        8 => 'আগস্ট',
        9 => 'সেপ্টেম্বর',
        10 => 'অক্টোবর',
        11 => 'নভেম্বর',
        12 => 'ডিসেম্বর',
    ];

    /**
     * @var array<int, string>
     */
    private const WEEKDAYS = [
        'রবিবার',
        'সোমবার',
        'মঙ্গলবার',
        'বুধবার',
        'বৃহস্পতিবার',
        'শুক্রবার',
        'শনিবার',
    ];

    /**
     * @var list<array{label: string, start: string, end: string}>
     */
    private const DEFAULT_DAY_PERIODS = [
        ['label' => 'ভোর', 'start' => '04:00', 'end' => '05:59'],
        ['label' => 'সকাল', 'start' => '06:00', 'end' => '11:59'],
        ['label' => 'দুপুর', 'start' => '12:00', 'end' => '14:59'],
        ['label' => 'বিকেল', 'start' => '15:00', 'end' => '17:59'],
        ['label' => 'সন্ধ্যা', 'start' => '18:00', 'end' => '19:59'],
        ['label' => 'রাত', 'start' => '20:00', 'end' => '03:59'],
    ];

    private const ASCII_DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

    private const BANGLA_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

    public function digits(string|int $value): string
    {
        return str_replace(self::ASCII_DIGITS, self::BANGLA_DIGITS, (string) $value);
    }

    public function date(CarbonInterface $utc, string $format = 'd F Y'): string
    {
        $local = CarbonImmutable::instance($utc)->setTimezone(self::TIMEZONE);
        $formatted = '';
        $length = strlen($format);

        for ($index = 0; $index < $length; $index++) {
            $token = $format[$index];

            if ($token === '\\' && $index + 1 < $length) {
                $formatted .= $format[++$index];

                continue;
            }

            $formatted .= match ($token) {
                'F', 'M' => self::MONTHS[(int) $local->format('n')],
                'l', 'D' => self::WEEKDAYS[(int) $local->format('w')],
                default => $local->format($token),
            };
        }

        return $this->digits($formatted);
    }

    public function time(CarbonInterface $utc): string
    {
        $local = CarbonImmutable::instance($utc)->setTimezone(self::TIMEZONE);
        $minutes = ((int) $local->format('G') * 60) + (int) $local->format('i');

        foreach ($this->dayPeriods() as $period) {
            $start = $this->minutesSinceMidnight($period['start']);
            $end = $this->minutesSinceMidnight($period['end']);
            $matches = $start <= $end
                ? $minutes >= $start && $minutes <= $end
                : $minutes >= $start || $minutes <= $end;

            if ($matches) {
                return $period['label'].' '.$this->digits($local->format('g:i')).' মিনিট';
            }
        }

        throw new UnexpectedValueException("No day-period setting covers local time [{$local->format('H:i')}].");
    }

    public function relative(CarbonInterface $utc): string
    {
        $timestamp = CarbonImmutable::instance($utc)->setTimezone('UTC')->getTimestamp();
        $difference = $timestamp - CarbonImmutable::now('UTC')->getTimestamp();
        $seconds = abs($difference);

        if ($seconds >= 86400) {
            return $this->date($utc);
        }

        if ($seconds < 60) {
            return 'এখন';
        }

        [$amount, $unit] = match (true) {
            $seconds < 3600 => [(int) floor($seconds / 60), 'মিনিট'],
            default => [(int) floor($seconds / 3600), 'ঘণ্টা'],
        };

        return $this->digits($amount).' '.$unit.($difference > 0 ? ' পরে' : ' আগে');
    }

    public function currency(float $amount): string
    {
        if (! is_finite($amount)) {
            throw new InvalidArgumentException('Currency amount must be finite.');
        }

        $formatted = number_format(abs($amount), 2, '.', '');
        [$integer, $fraction] = explode('.', $formatted, 2);

        if (strlen($integer) > 3) {
            $lastThree = substr($integer, -3);
            $remaining = substr($integer, 0, -3);
            $groups = [];

            while (strlen($remaining) > 2) {
                array_unshift($groups, substr($remaining, -2));
                $remaining = substr($remaining, 0, -2);
            }

            if ($remaining !== '') {
                array_unshift($groups, $remaining);
            }

            $integer = implode(',', $groups).','.$lastThree;
        }

        $sign = $amount < 0 ? '-' : '';

        return '৳ '.$this->digits($sign.$integer.'.'.$fraction);
    }

    /**
     * @return list<array{label: string, start: string, end: string}>
     */
    public function dayPeriods(): array
    {
        $configuredPeriods = SiteSetting::query()
            ->where('setting_key', 'display.day_periods')
            ->first()
            ?->setting_value;

        if ($configuredPeriods === null) {
            return self::DEFAULT_DAY_PERIODS;
        }

        if (! is_array($configuredPeriods)) {
            throw new UnexpectedValueException('The [display.day_periods] setting must be an array.');
        }

        $periods = [];

        foreach ($configuredPeriods as $period) {
            if (
                ! is_array($period)
                || ! is_string($period['label'] ?? null)
                || trim($period['label']) === ''
                || ! is_string($period['start'] ?? null)
                || ! is_string($period['end'] ?? null)
                || ! $this->isValidClockTime($period['start'])
                || ! $this->isValidClockTime($period['end'])
            ) {
                throw new UnexpectedValueException('The [display.day_periods] setting contains an invalid period.');
            }

            $periods[] = [
                'label' => $period['label'],
                'start' => $period['start'],
                'end' => $period['end'],
            ];
        }

        if ($periods === []) {
            throw new UnexpectedValueException('The [display.day_periods] setting must contain at least one period.');
        }

        return $periods;
    }

    private function isValidClockTime(string $value): bool
    {
        return preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d$/D', $value) === 1;
    }

    private function minutesSinceMidnight(string $value): int
    {
        [$hours, $minutes] = array_map('intval', explode(':', $value, 2));

        return ($hours * 60) + $minutes;
    }
}
