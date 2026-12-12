<?php

namespace App\Domains\Editorial\Http\Controllers\Admin;

use App\Domains\Editorial\Actions\ClassifyChange;
use App\Domains\Editorial\Actions\StartPublishedEdit;
use App\Domains\Editorial\Enums\ChangeType;
use App\Domains\Editorial\Http\Requests\Admin\ClassifyChangeRequest;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\ArticleRevision;
use App\Domains\Editorial\Services\DetectMaterialChange;
use App\Domains\Identity\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;

class PublishedEditController
{
    public function startEdit(Article $article, StartPublishedEdit $startPublishedEdit): RedirectResponse
    {
        $user = request()->user();
        abort_unless($user instanceof User, 403);
        $startPublishedEdit->handle($article, $user);

        return to_route('admin.articles.edit', $article)
            ->with('success', 'প্রকাশিত সংবাদটি সম্পাদনার জন্য খসড়া সংস্করণ তৈরি হয়েছে।');
    }

    public function preview(Article $article, DetectMaterialChange $detectMaterialChange): JsonResponse
    {
        Gate::authorize('classifyPublishedEdit', $article);
        $draft = ArticleRevision::query()
            ->whereKey($article->current_version_id)
            ->where('article_id', $article->getKey())
            ->where('status', 'draft')
            ->firstOrFail();
        $published = ArticleRevision::query()
            ->whereKey($article->published_version_id)
            ->where('article_id', $article->getKey())
            ->where('status', 'published')
            ->firstOrFail();
        $detection = $detectMaterialChange->handle($draft, $published);
        $flagged = in_array(true, $detection['flags'], true);

        return response()->json([
            ...$detection,
            'suggested_change_type' => $flagged ? ChangeType::Material->value : ChangeType::Minor->value,
        ]);
    }

    public function classify(
        ClassifyChangeRequest $request,
        Article $article,
        ClassifyChange $classifyChange,
    ): RedirectResponse {
        $user = $request->user();
        abort_unless($user instanceof User, 403);
        $data = $request->validated();
        $classifyChange->handle(
            $article,
            $user,
            ChangeType::from($data['change_type']),
            $data['remarks'],
        );

        return to_route('admin.articles.revisions.index', $article)
            ->with('success', 'সংস্করণটি শ্রেণিবদ্ধ করে পরবর্তী ধাপে পাঠানো হয়েছে।');
    }
}
