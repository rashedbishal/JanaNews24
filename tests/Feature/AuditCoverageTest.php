<?php

use Illuminate\Support\Facades\Route;

it('maps every mutating admin route to an audit action or exemption', function (): void {
    $actions = config('audit.actions');
    $exemptions = config('audit.exemptions');

    expect($actions)->toBeArray()->and($exemptions)->toBeArray();

    $mutatingMethods = ['POST', 'PUT', 'PATCH', 'DELETE'];
    $unmapped = [];

    foreach (Route::getRoutes()->getRoutes() as $route) {
        if (
            ! str_starts_with($route->uri(), 'admin/')
            || ! array_intersect($route->methods(), $mutatingMethods)
        ) {
            continue;
        }

        $name = $route->getName();
        if (
            ! is_string($name)
            || (! array_key_exists($name, $actions) && ! array_key_exists($name, $exemptions))
        ) {
            $unmapped[] = $name ?? $route->uri();
        }
    }

    expect($unmapped)->toBe([]);
});
