<?php

namespace App\Http\Middleware;

use App\Support\Http\PublicRequestState;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class PublicCacheHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        if ($request->routeIs('reader.*')) {
            $response->headers->set('Cache-Control', 'private, no-store, max-age=0');

            return $response;
        }

        if (! $request->routeIs('public.*')) {
            return $response;
        }

        if (PublicRequestState::isAnonymousReadWithoutSession($request)) {
            foreach ($response->headers->getCookies() as $cookie) {
                if ($cookie->getName() === 'XSRF-TOKEN') {
                    $response->headers->removeCookie($cookie->getName(), $cookie->getPath(), $cookie->getDomain());
                }
            }
        }

        $hasFlash = $request->hasSession()
            && (
                $request->session()->get('_flash.new', []) !== []
                || $request->session()->get('_flash.old', []) !== []
            );
        $readerGuardExists = array_key_exists('reader', (array) config('auth.guards', []));
        $isPersonalized = $request->user('web') !== null
            || ($readerGuardExists && $request->user('reader') !== null)
            || $hasFlash
            || $response->headers->getCookies() !== [];

        if ($isPersonalized || (! $response->isSuccessful() && ! $response->isRedirection())) {
            $response->headers->set('Cache-Control', 'private, no-store, max-age=0');

            return $response;
        }

        $maxAge = $request->routeIs('public.breaking')
            ? 30
            : max(0, (int) config('cache.public_max_age', 60));
        $response->headers->set('Cache-Control', "public, max-age={$maxAge}");
        $response->setVary(array_values(array_unique([...$response->getVary(), 'X-Inertia'])));

        return $response;
    }
}
