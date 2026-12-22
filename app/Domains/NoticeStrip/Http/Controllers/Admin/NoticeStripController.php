<?php

namespace App\Domains\NoticeStrip\Http\Controllers\Admin;

use App\Domains\Identity\Models\User;
use App\Domains\NoticeStrip\Actions\ManageNoticeStrips;
use App\Domains\NoticeStrip\Enums\NoticeSpeed;
use App\Domains\NoticeStrip\Http\Requests\Admin\ReorderNoticeStripsRequest;
use App\Domains\NoticeStrip\Http\Requests\Admin\SaveNoticeStripRequest;
use App\Domains\NoticeStrip\Http\Requests\Admin\ToggleNoticeStripRequest;
use App\Domains\NoticeStrip\Models\NoticeStrip;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class NoticeStripController
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $status = (string) $request->query('status', '');

        $items = NoticeStrip::query()
            ->when($search !== '', fn ($query) => $query->where('plain_text', 'like', "%{$search}%"))
            ->orderBy('display_order')
            ->orderBy('id')
            ->get()
            ->map(static fn (NoticeStrip $strip): array => [
                'id' => (int) $strip->getKey(),
                'message_json' => $strip->message_json,
                'plain_text' => $strip->plain_text,
                'speed' => $strip->speed->value,
                'is_active' => $strip->is_active,
                'starts_at' => $strip->starts_at?->toIso8601String(),
                'ends_at' => $strip->ends_at?->toIso8601String(),
                'display_order' => $strip->display_order,
                'status' => $strip->status()->value,
            ]);

        if ($status !== '') {
            $items = $items->filter(static fn (array $strip): bool => $strip['status'] === $status);
        }

        $items = $items->values()->all();

        return Inertia::render('admin/notice-strips/index', [
            'items' => $items,
            'filters' => ['search' => $search, 'status' => $status],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('admin/notice-strips/create', [
            'speeds' => $this->speeds(),
            'noticeStrip' => null,
        ]);
    }

    public function edit(NoticeStrip $noticeStrip): Response
    {
        return Inertia::render('admin/notice-strips/edit', [
            'speeds' => $this->speeds(),
            'noticeStrip' => [
                'id' => (int) $noticeStrip->getKey(),
                'message_json' => $noticeStrip->message_json,
                'speed' => $noticeStrip->speed->value,
                'is_active' => $noticeStrip->is_active,
                'starts_at' => $noticeStrip->starts_at?->toIso8601String(),
                'ends_at' => $noticeStrip->ends_at?->toIso8601String(),
            ],
        ]);
    }

    public function store(SaveNoticeStripRequest $request, ManageNoticeStrips $manager): RedirectResponse
    {
        $actor = $request->user();
        abort_unless($actor instanceof User, 401);
        $manager->save(null, $request->validated(), $actor);

        return to_route('admin.notice-strips.index')->with('success', __('admin.flash.created', [
            'entity' => __('admin.entities.notice_strip'),
        ]));
    }

    public function update(
        SaveNoticeStripRequest $request,
        NoticeStrip $noticeStrip,
        ManageNoticeStrips $manager,
    ): RedirectResponse {
        $actor = $request->user();
        abort_unless($actor instanceof User, 401);
        $manager->save($noticeStrip, $request->validated(), $actor);

        return to_route('admin.notice-strips.index')->with('success', __('admin.flash.updated', [
            'entity' => __('admin.entities.notice_strip'),
        ]));
    }

    public function toggle(
        ToggleNoticeStripRequest $request,
        NoticeStrip $noticeStrip,
        ManageNoticeStrips $manager,
    ): RedirectResponse {
        $actor = $request->user();
        abort_unless($actor instanceof User, 401);
        $manager->toggle($noticeStrip, $request->boolean('is_active'), $actor);

        return back()->with('success', __('admin.flash.status_updated', [
            'entity' => __('admin.entities.notice_strip'),
        ]));
    }

    public function destroy(NoticeStrip $noticeStrip, ManageNoticeStrips $manager): RedirectResponse
    {
        $manager->delete($noticeStrip);

        return to_route('admin.notice-strips.index')->with('success', __('admin.flash.deleted', [
            'entity' => __('admin.entities.notice_strip'),
        ]));
    }

    public function reorder(
        ReorderNoticeStripsRequest $request,
        ManageNoticeStrips $manager,
    ): RedirectResponse {
        $manager->reorder($request->validated('order'));

        return to_route('admin.notice-strips.index')->with('success', __('admin.flash.reordered', [
            'entity' => __('admin.entities.notice_strip'),
        ]));
    }

    /**
     * @return list<array{value: string, pixels_per_second: int}>
     */
    private function speeds(): array
    {
        return array_map(
            static fn (NoticeSpeed $speed): array => [
                'value' => $speed->value,
                'pixels_per_second' => $speed->pixelsPerSecond(),
            ],
            NoticeSpeed::cases(),
        );
    }
}
