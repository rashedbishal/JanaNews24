<?php

return [
    'display_timezone' => 'Asia/Dhaka',
    'currency' => 'BDT',
    'locale' => 'bn',
    // SampleContentSeeder normally refuses to run on a site that already has articles.
    'allow_sample_content_with_articles' => (bool) env('ALLOW_SAMPLE_CONTENT_WITH_ARTICLES', false),
    'day_periods' => [
        ['label' => 'ভোর', 'start' => '04:00', 'end' => '05:59'],
        ['label' => 'সকাল', 'start' => '06:00', 'end' => '11:59'],
        ['label' => 'দুপুর', 'start' => '12:00', 'end' => '14:59'],
        ['label' => 'বিকেল', 'start' => '15:00', 'end' => '17:59'],
        ['label' => 'সন্ধ্যা', 'start' => '18:00', 'end' => '19:59'],
        ['label' => 'রাত', 'start' => '20:00', 'end' => '03:59'],
    ],
];
