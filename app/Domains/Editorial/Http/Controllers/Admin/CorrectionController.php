<?php

namespace App\Domains\Editorial\Http\Controllers\Admin;

use App\Domains\Editorial\Actions\CreateCorrection;
use App\Domains\Editorial\Http\Requests\Admin\CreateCorrectionRequest;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;
use Illuminate\Http\RedirectResponse;

class CorrectionController
{
    public function store(
        CreateCorrectionRequest $request,
        Article $article,
        CreateCorrection $createCorrection,
    ): RedirectResponse {
        $user = $request->user();
        abort_unless($user instanceof User, 403);
        $data = $request->validated();
        $createCorrection->handle($article, $user, [
            'correction_note' => $data['correction_note'],
            'previous_text' => $data['previous_text'] ?? null,
            'corrected_text' => $data['corrected_text'] ?? null,
            'is_public' => (bool) $data['is_public'],
            'revision_id' => isset($data['revision_id']) ? (int) $data['revision_id'] : null,
        ]);

        return back()->with('success', 'সংশোধনী নথিভুক্ত হয়েছে।');
    }
}
