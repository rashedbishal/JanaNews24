<?php

namespace App\Domains\Homepage\Http\Controllers\Admin;

use App\Domains\Homepage\Actions\ManageHomepageItems;
use App\Domains\Homepage\Http\Requests\Admin\ReorderHomepageRequest;
use App\Domains\Homepage\Http\Requests\Admin\SaveHomepageItemRequest;
use App\Domains\Homepage\Models\HomepageItem;
use App\Domains\Homepage\Models\HomepageSection;
use App\Domains\Identity\Models\User;
use Illuminate\Http\RedirectResponse;

class HomepageItemController
{
    public function store(
        SaveHomepageItemRequest $request,
        HomepageSection $section,
        ManageHomepageItems $manager,
    ): RedirectResponse {
        $actor = $request->user();
        abort_unless($actor instanceof User, 401);
        $manager->add($section, [
            'article_id' => (string) $request->validated('article_id'),
        ], $actor);

        return to_route('admin.homepage.index')->with('success', __('admin.flash.homepage_item_added'));
    }

    public function update(
        SaveHomepageItemRequest $request,
        HomepageItem $item,
        ManageHomepageItems $manager,
    ): RedirectResponse {
        $manager->update($item, [
            'is_featured' => $request->boolean('is_featured'),
            'starts_at' => $request->validated('starts_at') === null
                ? null
                : (string) $request->validated('starts_at'),
            'ends_at' => $request->validated('ends_at') === null
                ? null
                : (string) $request->validated('ends_at'),
        ]);

        return to_route('admin.homepage.index')->with('success', __('admin.flash.updated', [
            'entity' => __('admin.entities.homepage_item'),
        ]));
    }

    public function destroy(HomepageItem $item, ManageHomepageItems $manager): RedirectResponse
    {
        $manager->delete($item);

        return to_route('admin.homepage.index')->with('success', __('admin.flash.homepage_item_removed'));
    }

    public function reorder(
        ReorderHomepageRequest $request,
        HomepageSection $section,
        ManageHomepageItems $manager,
    ): RedirectResponse {
        $manager->reorder($section, $request->validated('order'));

        return to_route('admin.homepage.index')->with('success', __('admin.flash.homepage_items_reordered'));
    }
}
