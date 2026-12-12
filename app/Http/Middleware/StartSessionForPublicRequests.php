<?php

namespace App\Http\Middleware;

use App\Support\Http\PublicRequestState;
use Closure;
use Illuminate\Session\ArraySessionHandler;
use Illuminate\Session\Middleware\StartSession;
use Illuminate\Session\Store;
use Symfony\Component\HttpFoundation\Response;

class StartSessionForPublicRequests extends StartSession
{
    public function handle($request, Closure $next): Response
    {
        if (! PublicRequestState::isAnonymousReadWithoutSession($request)) {
            return parent::handle($request, $next);
        }

        $session = new Store((string) config('session.cookie'), new ArraySessionHandler(0));
        $session->start();
        $request->setLaravelSession($session);

        return $next($request);
    }
}
