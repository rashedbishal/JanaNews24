<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;

class SecurityHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        /** @var Response $response */
        $response = $next($request);

        $response->headers->set('X-Content-Type-Options', 'nosniff');
        $response->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');
        $response->headers->set('X-Frame-Options', 'DENY');
        $response->headers->set(
            'Permissions-Policy',
            'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
        );

        $devSources = $this->devSources();
        $devOrigins = $devSources['origins'] === []
            ? ''
            : ' '.implode(' ', $devSources['origins']);
        $viteWebSocket = $devSources['vite_websocket'] === null
            ? ''
            : ' '.$devSources['vite_websocket'];

        $response->headers->set(
            'Content-Security-Policy',
            "default-src 'self'; "
            ."base-uri 'self'; "
            ."object-src 'none'; "
            ."frame-ancestors 'none'; "
            ."form-action 'self'; "
            ."script-src 'self' 'unsafe-inline'{$devOrigins} https://www.googletagmanager.com https://www.google-analytics.com https://connect.facebook.net https://*.facebook.com; "
            ."style-src 'self' 'unsafe-inline'{$devOrigins}; "
            ."img-src 'self' data: blob:{$devOrigins} https://www.googletagmanager.com https://www.google-analytics.com https://*.facebook.com https://*.fbcdn.net; "
            ."font-src 'self' data:{$devOrigins}; "
            ."connect-src 'self'{$devOrigins}{$viteWebSocket} https://www.google-analytics.com https://analytics.google.com https://region1.google-analytics.com https://*.facebook.com https://graph.facebook.com; "
            ."frame-src 'self' https://www.youtube-nocookie.com https://www.facebook.com https://*.facebook.com; "
            ."media-src 'self' blob:{$devOrigins};",
        );

        if (app()->isProduction() && $request->isSecure()) {
            $response->headers->set(
                'Strict-Transport-Security',
                'max-age=31536000; includeSubDomains',
            );
        }

        return $response;
    }

    /**
     * @return array{origins: list<string>, vite_websocket: string|null}
     */
    private function devSources(): array
    {
        if (! app()->isLocal()) {
            return ['origins' => [], 'vite_websocket' => null];
        }

        $origins = [];
        $viteOrigin = $this->viteDevServerOrigin();

        if ($viteOrigin !== null) {
            $origins[] = $viteOrigin;
        }

        $appUrl = config('app.url');

        if (is_string($appUrl)) {
            $appOrigin = $this->originFromUrl($appUrl, allowPath: true);

            if ($appOrigin !== null) {
                $origins[] = $appOrigin;
            } else {
                Log::warning('Invalid APP_URL; omitting its origin from the local CSP.');
            }
        }

        $viteWebSocket = null;

        if ($viteOrigin !== null) {
            $webSocketScheme = str_starts_with($viteOrigin, 'https://') ? 'wss://' : 'ws://';
            $viteAuthority = substr($viteOrigin, strpos($viteOrigin, '://') + 3);
            $viteWebSocket = $webSocketScheme.$viteAuthority;
        }

        return [
            'origins' => array_values(array_unique($origins)),
            'vite_websocket' => $viteWebSocket,
        ];
    }

    private function viteDevServerOrigin(): ?string
    {
        $hotFile = config('app.vite_hot_file') ?: public_path('hot');

        if (! is_file($hotFile)) {
            return null;
        }

        if (! is_readable($hotFile)) {
            Log::warning('Vite hot file is unreadable; omitting its origin from the CSP.', [
                'path' => $hotFile,
            ]);

            return null;
        }

        $contents = file_get_contents($hotFile);

        if ($contents === false) {
            Log::warning('Unable to read Vite hot file; omitting its origin from the CSP.', [
                'path' => $hotFile,
            ]);

            return null;
        }

        $origin = $this->originFromUrl($contents);

        if ($origin === null) {
            Log::warning('Invalid Vite hot-file URL; omitting its origin from the CSP.', [
                'path' => $hotFile,
            ]);
        }

        return $origin;
    }

    private function originFromUrl(string $url, bool $allowPath = false): ?string
    {
        $url = trim($url);

        if (preg_match('/[\x00-\x20\x7f]/', $url) === 1) {
            return null;
        }

        $parts = parse_url($url);

        if (! is_array($parts)) {
            return null;
        }

        $scheme = $parts['scheme'] ?? null;
        $host = $parts['host'] ?? null;
        $normalizedHost = is_string($host) ? trim($host, '[]') : '';
        $validHostname = preg_match(
            '/\A(?=.{1,253}\z)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(?:\.(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?))*\z/i',
            $normalizedHost,
        ) === 1;
        $validIpAddress = filter_var($normalizedHost, FILTER_VALIDATE_IP) !== false;
        $validPath = $allowPath || in_array($parts['path'] ?? '', ['', '/'], true);

        if (
            ! in_array($scheme, ['http', 'https'], true)
            || (! $validHostname && ! $validIpAddress)
            || ! $validPath
            || array_key_exists('user', $parts)
            || array_key_exists('pass', $parts)
            || array_key_exists('query', $parts)
            || array_key_exists('fragment', $parts)
        ) {
            return null;
        }

        $sourceHost = str_contains($normalizedHost, ':')
            ? "[{$normalizedHost}]"
            : $normalizedHost;

        return strtolower((string) $scheme).'://'.strtolower($sourceHost)
            .(isset($parts['port']) ? ':'.$parts['port'] : '');
    }
}
