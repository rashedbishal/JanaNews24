<?php

namespace App\Support\Bangla;

use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use LogicException;

class BongabdoCalendar
{
    private const TIMEZONE = 'Asia/Dhaka';

    /**
     * @var list<string>
     */
    private const MONTHS = [
        'বৈশাখ',
        'জ্যৈষ্ঠ',
        'আষাঢ়',
        'শ্রাবণ',
        'ভাদ্র',
        'আশ্বিন',
        'কার্তিক',
        'অগ্রহায়ণ',
        'পৌষ',
        'মাঘ',
        'ফাল্গুন',
        'চৈত্র',
    ];

    public function __construct(private readonly BanglaFormatter $formatter) {}

    public function format(CarbonInterface $utc): string
    {
        $local = CarbonImmutable::instance($utc)->setTimezone(self::TIMEZONE);
        $yearStarted = $local->month > 4 || ($local->month === 4 && $local->day >= 14);
        $gregorianStartYear = $yearStarted ? $local->year : $local->year - 1;
        $banglaYear = $gregorianStartYear - 593;
        $yearStart = CarbonImmutable::create(
            $gregorianStartYear,
            4,
            14,
            0,
            0,
            0,
            self::TIMEZONE,
        );
        $daysSinceYearStart = (int) $yearStart->diffInDays($local->startOfDay());
        $monthLengths = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30];
        $monthLengths[] = checkdate(2, 29, $gregorianStartYear + 1) ? 30 : 29;
        $monthLengths[] = 30;

        foreach ($monthLengths as $index => $monthLength) {
            if ($daysSinceYearStart < $monthLength) {
                $day = $daysSinceYearStart + 1;

                return $this->formatter->digits($day).' '.self::MONTHS[$index].' '
                    .$this->formatter->digits($banglaYear);
            }

            $daysSinceYearStart -= $monthLength;
        }

        throw new LogicException('Could not resolve the date in the revised Bangladesh calendar.');
    }
}
