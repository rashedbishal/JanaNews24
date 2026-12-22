<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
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
        $dev = $this->devSources();

        $response->headers->set(
            'Content-Security-Policy',
            "default-src 'self'; "
            ."base-uri 'self'; "
            ."object-src 'none'; "
            ."frame-ancestors 'none'; "
            ."form-action 'self'; "
            ."script-src 'self' 'unsafe-inline'{$dev} https://www.googletagmanager.com https://www.google-analytics.com https://connect.facebook.net https://*.facebook.com; "
            ."style-src 'self' 'unsafe-inline'{$dev}; "
            ."img-src 'self' data: blob:{$dev} https://www.googletagmanager.com https://www.google-analytics.com https://*.facebook.com https://*.fbcdn.net; "
            ."font-src 'self' data:{$dev}; "
            ."connect-src 'self'{$dev} https://www.google-analytics.com https://analytics.google.com https://region1.google-analytics.com https://*.facebook.com https://graph.facebook.com; "
            ."frame-src 'self' https://www.youtube-nocookie.com https://www.facebook.com https://*.facebook.com; "
            ."media-src 'self' blob:{$dev};",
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
     * Local development only: allow the Vite dev server (named in public/hot)
     * and this app's own configured address, so a page opened on another
     * address (localhost, LAN IP) still gets its scripts, styles, fonts and
     * pictures. Production gets nothing extra.
     */
    private function devSources(): string
    {
        if (! app()->isLocal()) {
            return '';
        }

        $origins = [];
        $hot = public_path('hot');

        if (is_file($hot)) {
            $vite = rtrim(trim((string) file_get_contents($hot)), '/');
            $parts = parse_url($vite);

            if (isset($parts['scheme'], $parts['host'])) {
                $origins[] = $vite;
                $origins[] = ($parts['scheme'] === 'https' ? 'wss' : 'ws').'://'.$parts['host'].(isset($parts['port']) ? ':'.$parts['port'] : '');
            }
        }

        $app = parse_url((string) config('app.url'));

        if (isset($app['scheme'], $app['host'])) {
            $origins[] = $app['scheme'].'://'.$app['host'].(isset($app['port']) ? ':'.$app['port'] : '');
        }

        return $origins === [] ? '' : ' '.implode(' ', array_unique($origins));
    }
}
