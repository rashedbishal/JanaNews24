<?php

namespace App\Domains\Homepage\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Homepage\Models\HomepageSection;
use App\Domains\Homepage\Services\HomepageBuilder;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ManageHomepageSections
{
    /**
     * @param  array<string, mixed>  $values
     */
    public function save(?HomepageSection $section, array $values): HomepageSection
    {
        $result = DB::transaction(function () use ($section, $values): HomepageSection {
            $section = $section === null
                ? new HomepageSection
                : HomepageSection::query()->whereKey($section->getKey())->lockForUpdate()->firstOrFail();
            $oldValues = $section->exists ? $this->snapshot($section) : null;
            $values['source_category_id'] = $values['source_type'] === 'category'
                ? $values['source_category_id']
                : null;

            if (! $section->exists) {
                $values['display_order'] = ((int) HomepageSection::query()->max('display_order')) + 1;
            }

            $section->fill($values)->save();

            app(AuditLogger::class)->log(
                $oldValues === null ? 'homepage_section.created' : 'homepage_section.updated',
                $section,
                $oldValues,
                $this->snapshot($section),
            );

            return $section->refresh();
        });

        app(HomepageBuilder::class)->invalidate();

        return $result;
    }

    public function delete(HomepageSection $section): void
    {
        DB::transaction(function () use ($section): void {
            $section = HomepageSection::query()->whereKey($section->getKey())->lockForUpdate()->firstOrFail();
            $oldValues = $this->snapshot($section);
            $section->delete();

            app(AuditLogger::class)->log('homepage_section.deleted', $section, $oldValues, null);
        });

        app(HomepageBuilder::class)->invalidate();
    }

    /**
     * @param  list<int|string>  $orderedIds
     */
    public function reorder(array $orderedIds): void
    {
        $orderedIds = array_map('intval', $orderedIds);

        DB::transaction(function () use ($orderedIds): void {
            $sections = HomepageSection::query()
                ->whereIn('id', $orderedIds)
                ->lockForUpdate()
                ->get();

            if ($sections->count() !== count($orderedIds)) {
                throw ValidationException::withMessages([
                    'order' => __('admin.errors.homepage_section_unavailable'),
                ]);
            }

            $allIds = HomepageSection::query()->orderBy('display_order')->orderBy('id')->lockForUpdate()->pluck('id')
                ->map(static fn (int|string $id): int => (int) $id)
                ->all();
            $expected = $allIds;
            $requested = $orderedIds;
            sort($expected);
            sort($requested);

            if ($expected !== $requested) {
                throw ValidationException::withMessages([
                    'order' => __('admin.errors.all_homepage_sections_required'),
                ]);
            }

            if ($allIds === $orderedIds) {
                return;
            }

            $sectionsById = $sections->keyBy(static fn (HomepageSection $item): int => (int) $item->getKey());

            foreach ($orderedIds as $index => $sectionId) {
                $section = $sectionsById->get($sectionId);

                if (! $section instanceof HomepageSection) {
                    throw ValidationException::withMessages([
                        'order' => __('admin.errors.homepage_section_unavailable'),
                    ]);
                }

                $section->display_order = $index + 1;
                $section->save();
            }

            app(AuditLogger::class)->log(
                'homepage_section.reordered',
                'homepage_sections',
                ['order' => $allIds],
                ['order' => $orderedIds],
            );
        });

        app(HomepageBuilder::class)->invalidate();
    }

    /**
     * @return array<string, mixed>
     */
    private function snapshot(HomepageSection $section): array
    {
        return [
            'name' => $section->name,
            'slug' => $section->slug,
            'layout_type' => $section->layout_type,
            'source_type' => $section->source_type->value,
            'source_category_id' => $section->source_category_id,
            'display_order' => $section->display_order,
            'max_items' => $section->max_items,
            'is_active' => $section->is_active,
        ];
    }
}
