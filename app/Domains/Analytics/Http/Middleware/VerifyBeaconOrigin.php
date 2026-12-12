<?php

namespace App\Domains\Analytics\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class VerifyBeaconOrigin
{
    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $origin = $request->headers->get('Origin');
        $expectedOrigin = $request->getSchemeAndHttpHost();

        abort_unless(
            is_string($origin)
                && hash_equals(mb_strtolower($expectedOrigin), mb_strtolower(rtrim($origin, '/'))),
            403,
            'Invalid request origin.',
        );

        return $next($request);
    }
}
