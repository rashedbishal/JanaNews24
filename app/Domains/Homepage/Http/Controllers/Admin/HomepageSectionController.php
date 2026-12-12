<?php

namespace App\Domains\Homepage\Http\Controllers\Admin;

use App\Domains\Homepage\Actions\ManageHomepageSections;
use App\Domains\Homepage\Http\Requests\Admin\ReorderHomepageRequest;
use App\Domains\Homepage\Http\Requests\Admin\SaveHomepageSectionRequest;
use App\Domains\Homepage\Models\HomepageSection;
use Illuminate\Http\RedirectResponse;

class HomepageSectionController
{
    public function store(SaveHomepageSectionRequest $request, ManageHomepageSections $manager): RedirectResponse
    {
        $manager->save(null, $request->validated());

        return to_route('admin.homepage.index')->with('success', 'হোমপেজ সেকশন তৈরি হয়েছে।');
    }

    public function update(
        SaveHomepageSectionRequest $request,
        HomepageSection $section,
        ManageHomepageSections $manager,
    ): RedirectResponse {
        $manager->save($section, $request->validated());

        return to_route('admin.homepage.index')->with('success', 'হোমপেজ সেকশন হালনাগাদ হয়েছে।');
    }

    public function destroy(HomepageSection $section, ManageHomepageSections $manager): RedirectResponse
    {
        $manager->delete($section);

        return to_route('admin.homepage.index')->with('success', 'হোমপেজ সেকশন মুছে ফেলা হয়েছে।');
    }

    public function reorder(ReorderHomepageRequest $request, ManageHomepageSections $manager): RedirectResponse
    {
        $manager->reorder($request->validated('order'));

        return to_route('admin.homepage.index')->with('success', 'হোমপেজ সেকশনের ক্রম হালনাগাদ হয়েছে।');
    }
}
