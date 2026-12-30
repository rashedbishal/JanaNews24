<?php

use App\Domains\Editorial\Exceptions\ArticleStateException;
use App\Http\Middleware\HandleAppearance;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\PublicCacheHeaders;
use App\Http\Middleware\RequireAdminPermission;
use App\Http\Middleware\SecurityHeaders;
use App\Http\Middleware\SetAdminLocale;
use App\Http\Middleware\StartSessionForPublicRequests;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\PostTooLargeException;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Http\Request;
use Illuminate\Session\Middleware\StartSession;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

require_once __DIR__.'/../app/Support/Hosting/pcntl-fallback.php';

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
        then: function (): void {
            Route::group([
                'middleware' => config('fortify.middleware', ['web']),
                'domain' => config('fortify.domain'),
                'prefix' => config('fortify.prefix'),
            ], function (): void {
                require base_path('routes/fortify.php');
            });

            Route::middleware('web')
                ->prefix('admin')
                ->name('admin.')
                ->group(base_path('routes/admin.php'));

            Route::middleware('web')
                ->name('public.')
                ->group(base_path('routes/public.php'));

            Route::middleware('web')
                ->prefix('account')
                ->name('reader.')
                ->group(base_path('routes/reader.php'));
        },
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias([
            'permission' => RequireAdminPermission::class,
        ]);
        $middleware->encryptCookies(except: ['appearance', 'sidebar_state']);
        $middleware->redirectGuestsTo(static fn (Request $request): string => $request->routeIs(
            'reader.*',
            'public.bookmarks.*',
            'public.comments.*',
        ) ? route('reader.login') : route('login'));
        $middleware->redirectUsersTo(static fn (Request $request): string => $request->user('reader') !== null
            ? route('reader.account')
            : route('admin.dashboard'));

        $middleware->web(
            prepend: [PublicCacheHeaders::class],
            append: [
                HandleAppearance::class,
                SetAdminLocale::class,
                HandleInertiaRequests::class,
                AddLinkHeadersForPreloadedAssets::class,
                SecurityHeaders::class,
            ],
            replace: [
                StartSession::class => StartSessionForPublicRequests::class,
            ],
        );
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->render(function (PostTooLargeException $exception, Request $request) {
            if (
                ! in_array($request->method(), ['POST', 'PUT'], true)
                || ! $request->is('admin/media', 'admin/media/uploads', 'admin/media/uploads/*')
            ) {
                return null;
            }

            $message = __('media.post_too_large', [], 'bn');

            if ($request->expectsJson()) {
                return response()->json([
                    'message' => $message,
                    'errors' => ['files' => [$message]],
                ], 413);
            }

            return app(StartSession::class)->handle(
                $request,
                fn (Request $request) => back()->withErrors(['files' => $message]),
            );
        });
        $exceptions->render(function (ArticleStateException $exception, Request $request) {
            if ($request->expectsJson()) {
                return response()->json(['message' => $exception->getMessage()], 409);
            }

            return back()->with('error', $exception->getMessage());
        });
        $exceptions->respond(function (Response $response, Throwable $exception, Request $request): Response {
            $status = $response->getStatusCode();

            if ($status === 403 && $request->is('admin', 'admin/*')) {
                if ($request->expectsJson()) {
                    return response()->json(['message' => __('admin.forbidden')], 403);
                }

                $forbidden = Inertia::render('admin/errors/forbidden', [
                    'message' => __('admin.forbidden'),
                ])->toResponse($request);
                $forbidden->setStatusCode(403);

                return $forbidden;
            }

            if (
                ! $request->expectsJson()
                && $request->is('admin', 'admin/*')
                && in_array($status, [404, 500], true)
            ) {
                $page = $status === 404
                    ? 'admin/errors/not-found'
                    : 'admin/errors/server-error';
                $errorResponse = Inertia::render($page)->toResponse($request);
                $errorResponse->setStatusCode($status);
                $errorResponse->headers->set('Cache-Control', 'private, no-store, max-age=0');

                return $errorResponse;
            }

            if ($request->expectsJson() || ! in_array($status, [404, 500], true)) {
                return $response;
            }

            $errorResponse = Inertia::render('public/errors/'.$status, [
                'homeUrl' => route('public.home', [], false),
            ])->toResponse($request);

            $errorResponse->setStatusCode($status);
            $errorResponse->headers->set('Cache-Control', 'private, no-store, max-age=0');

            return $errorResponse;
        });
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
    })->create();
