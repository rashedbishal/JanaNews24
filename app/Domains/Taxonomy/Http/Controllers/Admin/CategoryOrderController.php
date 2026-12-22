<?php

namespace App\Domains\Taxonomy\Http\Controllers\Admin;

use App\Domains\Taxonomy\Actions\ReorderCategories;
use App\Domains\Taxonomy\Http\Requests\Admin\CategoryOrderRequest;
use Illuminate\Http\RedirectResponse;

class CategoryOrderController
{
    public function store(CategoryOrderRequest $request, ReorderCategories $reorderCategories): RedirectResponse
    {
        $reorderCategories->handle($request->validated('order'));

        return to_route('admin.categories.index')->with('success', __('admin.flash.reordered', [
            'entity' => __('admin.entities.category'),
        ]));
    }
}
