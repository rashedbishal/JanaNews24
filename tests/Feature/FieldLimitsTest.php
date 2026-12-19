<?php

use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Models\User;

beforeEach(function (): void {
    $this->actingAs(grantAdminPermissions(
        User::factory()->create(),
        AdminPermission::CategoriesCreate,
        AdminPermission::TagsCreate,
        AdminPermission::ContributorsCreate,
        AdminPermission::GalleriesCreate,
        AdminPermission::HomepageSectionsCreate,
    ));
});

// Each row: route, field, limit. Bangla letters check that limits count
// characters, not bytes.
dataset('field limits', [
    'category name' => ['admin.categories.store', 'name', 40],
    'category english name' => ['admin.categories.store', 'name_en', 40],
    'tag name' => ['admin.tags.store', 'name', 40],
    'contributor name' => ['admin.contributors.store', 'name', 80],
    'contributor designation' => ['admin.contributors.store', 'designation', 80],
    'gallery title' => ['admin.galleries.store', 'title', 120],
    'gallery description' => ['admin.galleries.store', 'description', 1000],
    'category description' => ['admin.categories.store', 'description', 300],
    'contributor bio' => ['admin.contributors.store', 'bio', 600],
    'homepage section description' => ['admin.homepage-sections.store', 'description', 200],
]);

it('rejects text over the field limit', function (string $route, string $field, int $limit): void {
    $this->post(route($route), [$field => str_repeat('অ', $limit + 1)])
        ->assertSessionHasErrors($field);
})->with('field limits');

it('accepts text exactly at the field limit', function (string $route, string $field, int $limit): void {
    $this->post(route($route), [$field => str_repeat('অ', $limit)])
        ->assertSessionDoesntHaveErrors($field);
})->with('field limits');
