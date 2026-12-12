<?php

namespace App\Domains\Analytics\Http\Controllers\Admin;

use App\Domains\Analytics\Services\AnalyticsReport;
use Inertia\Inertia;
use Inertia\Response;

class AnalyticsController
{
    public function __invoke(AnalyticsReport $report): Response
    {
        return Inertia::render('admin/analytics/index', $report->overview());
    }
}
