<?php

namespace App\Http\Middleware;

use App\Domains\Identity\Models\User;
use Closure;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class RequireAdminPermission
{
    public function handle(Request $request, Closure $next, string ...$permissions): Response
    {
        $user = $request->user('web');

        if ($user instanceof User) {
            foreach ($permissions as $permission) {
                if ($user->hasPermission($permission)) {
                    return $next($request);
                }
            }
        }

        $message = __('admin.forbidden');

        if ($request->expectsJson()) {
            return response()->json(['message' => $message], Response::HTTP_FORBIDDEN);
        }

        $response = Inertia::render('admin/errors/forbidden', [
            'message' => $message,
        ])->toResponse($request);
        $response->setStatusCode(Response::HTTP_FORBIDDEN);

        return $response;
    }
}
