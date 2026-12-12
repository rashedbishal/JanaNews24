<?php

namespace App\Domains\Settings\Http\Controllers\Public\Seo;

use App\Domains\Settings\Services\SitemapBuilder;
use App\Support\XmlResponse;
use Illuminate\Http\Response;

class SitemapController
{
    public function index(SitemapBuilder $sitemaps): Response
    {
        return XmlResponse::make($sitemaps->index());
    }

    public function articles(int $year, int $month, SitemapBuilder $sitemaps): Response
    {
        abort_unless($year >= 2000 && $month >= 1 && $month <= 12, 404);

        return XmlResponse::make($sitemaps->articles($year, $month));
    }

    public function categories(SitemapBuilder $sitemaps): Response
    {
        return XmlResponse::make($sitemaps->categories());
    }

    public function contributors(SitemapBuilder $sitemaps): Response
    {
        return XmlResponse::make($sitemaps->contributors());
    }

    public function news(SitemapBuilder $sitemaps): Response
    {
        return XmlResponse::make($sitemaps->news());
    }
}
