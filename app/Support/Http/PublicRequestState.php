<?php

namespace App\Support\Http;

use Illuminate\Http\Request;

class PublicRequestState
{
    public static function isAnonymousReadWithoutSession(Request $request): bool
    {
        return $request->routeIs('public.*')
            && in_array($request->method(), ['GET', 'HEAD'], true)
            && ! $request->hasCookie((string) config('session.cookie'));
    }
}
