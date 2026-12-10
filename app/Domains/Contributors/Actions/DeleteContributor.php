<?php

namespace App\Domains\Contributors\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Contributors\Models\Contributor;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class DeleteContributor
{
    public function handle(Contributor $contributor): void
    {
        DB::transaction(function () use ($contributor): void {
            $contributor = Contributor::query()
                ->whereKey($contributor->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            $hasPublishedArticles = Article::query()
                ->where('status', ArticleStatus::Published->value)
                ->whereHas(
                    'authors',
                    static fn (Builder $query) => $query->where('contributors.id', $contributor->getKey()),
                )
                ->exists();

            if ($hasPublishedArticles) {
                throw ValidationException::withMessages([
                    'contributor' => 'প্রকাশিত সংবাদে যুক্ত অবদানকারীকে মুছবেন না; নিষ্ক্রিয় করুন।',
                ]);
            }

            $oldValues = Arr::only($contributor->getAttributes(), SaveContributor::auditedFields());
            $contributor->delete();

            app(AuditLogger::class)->log(
                'contributor.deleted',
                $contributor,
                $oldValues,
                null,
            );
        });
    }
}
