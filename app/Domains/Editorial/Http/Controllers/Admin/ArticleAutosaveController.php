<?php

namespace App\Domains\Editorial\Http\Controllers\Admin;

use App\Domains\Editorial\Actions\SaveWorkingDraft;
use App\Domains\Editorial\Http\Requests\Admin\SaveArticleDraftRequest;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;
use Illuminate\Http\JsonResponse;

class ArticleAutosaveController
{
    public function __invoke(
        SaveArticleDraftRequest $request,
        Article $article,
        SaveWorkingDraft $saveWorkingDraft,
    ): JsonResponse {
        $user = $request->user();
        abort_unless($user instanceof User, 403);
        $saveWorkingDraft->handle($article, $user, $request->validated());

        return response()->json([
            'saved_at' => now()->toIso8601String(),
        ]);
    }
}
