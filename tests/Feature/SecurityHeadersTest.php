<?php

use App\Http\Middleware\SecurityHeaders;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

it('allows the exact Vite development origin in local CSP directives', function (): void {
    $hotFile = tempnam(sys_get_temp_dir(), 'vite-hot-');

    expect($hotFile)->not->toBeFalse();

    file_put_contents($hotFile, 'http://192.168.0.108:5173');
    config([
        'app.url' => 'http://localhost:8000',
        'app.vite_hot_file' => $hotFile,
    ]);
    app()->instance('env', 'local');

    try {
        $response = (new SecurityHeaders)->handle(
            Request::create('/'),
            static fn (): Response => new Response,
        );
    } finally {
        unlink($hotFile);
    }

    $policy = (string) $response->headers->get('Content-Security-Policy');

    expect($policy)
        ->toMatch('/script-src [^;]*http:\/\/192\.168\.0\.108:5173/')
        ->toMatch('/style-src [^;]*http:\/\/192\.168\.0\.108:5173/')
        ->toMatch('/font-src [^;]*http:\/\/192\.168\.0\.108:5173/')
        ->toMatch('/img-src [^;]*http:\/\/192\.168\.0\.108:5173/')
        ->toMatch('/connect-src [^;]*http:\/\/192\.168\.0\.108:5173/')
        ->toMatch('/media-src [^;]*http:\/\/192\.168\.0\.108:5173/')
        ->toMatch('/connect-src [^;]*ws:\/\/192\.168\.0\.108:5173/')
        ->toMatch('/connect-src [^;]*http:\/\/localhost:8000/');
});

it('does not add an unsafe or non-local Vite origin to the CSP', function (): void {
    $hotFile = tempnam(sys_get_temp_dir(), 'vite-hot-');

    expect($hotFile)->not->toBeFalse();

    config([
        'app.url' => 'http://localhost:8000',
        'app.vite_hot_file' => $hotFile,
    ]);

    try {
        file_put_contents($hotFile, 'http://192.168.0.108:5173');
        app()->instance('env', 'production');
        $productionResponse = (new SecurityHeaders)->handle(
            Request::create('/'),
            static fn (): Response => new Response,
        );

        file_put_contents($hotFile, 'http://192.168.0.108:5173; script-src *');
        app()->instance('env', 'local');
        $invalidResponse = (new SecurityHeaders)->handle(
            Request::create('/'),
            static fn (): Response => new Response,
        );
    } finally {
        unlink($hotFile);
    }

    expect((string) $productionResponse->headers->get('Content-Security-Policy'))
        ->not->toContain('192.168.0.108:5173');
    expect((string) $productionResponse->headers->get('Content-Security-Policy'))
        ->not->toContain('localhost:8000');
    expect((string) $invalidResponse->headers->get('Content-Security-Policy'))
        ->not->toContain('192.168.0.108:5173')
        ->not->toContain('script-src *')
        ->toContain('http://localhost:8000');
});
