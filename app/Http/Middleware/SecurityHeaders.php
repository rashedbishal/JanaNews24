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
        $response->headers->set(
            'Content-Security-Policy',
            "default-src 'self'; "
            ."base-uri 'self'; "
            ."object-src 'none'; "
            ."frame-ancestors 'none'; "
            ."form-action 'self'; "
            ."script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com https://connect.facebook.net https://*.facebook.com; "
            ."style-src 'self' 'unsafe-inline'; "
            ."img-src 'self' data: blob: https://www.googletagmanager.com https://www.google-analytics.com https://*.facebook.com https://*.fbcdn.net; "
            ."font-src 'self' data:; "
            ."connect-src 'self' https://www.google-analytics.com https://analytics.google.com https://region1.google-analytics.com https://*.facebook.com https://graph.facebook.com; "
            ."frame-src 'self' https://www.youtube-nocookie.com https://www.facebook.com https://*.facebook.com; "
            ."media-src 'self' blob:;",
        );

        if (app()->isProduction() && $request->isSecure()) {
            $response->headers->set(
                'Strict-Transport-Security',
                'max-age=31536000; includeSubDomains',
            );
        }

        return $response;
    }
}
