<?php

namespace App\Domains\Analytics\Http\Controllers\Public;

use App\Domains\Analytics\Jobs\RecordArticleView;
use App\Domains\Editorial\Models\Article;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Symfony\Component\HttpFoundation\Response;

class ViewBeaconController
{
    public function __invoke(Request $request, int $id): Response
    {
        $article = Article::query()->publicVisible()->findOrFail($id);
        $userAgent = $request->userAgent() ?? '';

        if ($userAgent === '' || preg_match('/bot|crawler|spider|slurp|preview|headless|monitor/i', $userAgent) === 1) {
            return response()->noContent();
        }

        $ip = $request->ip() ?? '';
        if ($ip === '') {
            return response()->noContent();
        }

        $dailySalt = hash_hmac('sha256', now('UTC')->toDateString(), (string) config('app.key'));
        $visitorHash = hash('sha256', $ip.$userAgent.$dailySalt);
        $dedupeMinutes = max(1, (int) config('analytics.dedupe_minutes', 30));
        $dedupeKey = "analytics:view:{$article->getKey()}:{$visitorHash}";

        if (! Cache::add($dedupeKey, true, now('UTC')->addMinutes($dedupeMinutes))) {
            return response()->noContent();
        }

        RecordArticleView::dispatch(
            (int) $article->getKey(),
            $visitorHash,
            $this->deviceType($userAgent),
            $this->referrerDomain($request->headers->get('referer')),
            now('UTC')->toDateTimeString(),
        );

        return response()->noContent();
    }

    private function deviceType(string $userAgent): string
    {
        return match (true) {
            preg_match('/ipad|tablet|kindle|silk/i', $userAgent) === 1 => 'tablet',
            preg_match('/mobile|iphone|ipod|android/i', $userAgent) === 1 => 'mobile',
            default => 'desktop',
        };
    }

    private function referrerDomain(?string $referrer): ?string
    {
        if ($referrer === null || $referrer === '') {
            return null;
        }

        $host = parse_url($referrer, PHP_URL_HOST);

        return is_string($host) && $host !== '' ? mb_strtolower($host) : null;
    }
}
