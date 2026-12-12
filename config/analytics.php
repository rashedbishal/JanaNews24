<?php

return [
    'dedupe_minutes' => 30,
    'raw_retention_days' => (int) env('ANALYTICS_RAW_RETENTION_DAYS', 90),
];
