<?php

namespace App\Http\Middleware;

use App\Domains\Readers\Models\Reader;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureReaderIsVerified
{
    public function handle(Request $request, Closure $next): Response
    {
        $reader = $request->user('reader');

        if (! $reader instanceof Reader) {
            return redirect()->route('reader.login');
        }

        if (! $reader->hasVerifiedEmail()) {
            if ($request->expectsJson()) {
                abort(403, __('readers.email_unverified'));
            }

            return redirect()->route('reader.verification.notice');
        }

        return $next($request);
    }
}
