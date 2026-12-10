<?php

namespace App\Domains\Contributors\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Contributors\Models\Contributor;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

class SaveContributor
{
    /**
     * @param  array<string, mixed>  $attributes
     */
    public function handle(?Contributor $contributor, array $attributes): Contributor
    {
        return DB::transaction(function () use ($contributor, $attributes): Contributor {
            $isNew = $contributor === null;
            $contributor = $isNew
                ? new Contributor
                : Contributor::query()->whereKey($contributor->getKey())->lockForUpdate()->firstOrFail();
            $oldValues = Arr::only($contributor->getAttributes(), self::auditedFields());

            $contributor->fill($attributes);
            $contributor->save();

            if ($isNew) {
                app(AuditLogger::class)->log(
                    'contributor.created',
                    $contributor,
                    null,
                    Arr::only($contributor->getAttributes(), self::auditedFields()),
                );
            } elseif ($contributor->wasChanged(self::auditedFields())) {
                app(AuditLogger::class)->log(
                    'contributor.updated',
                    $contributor,
                    $oldValues,
                    Arr::only($contributor->getAttributes(), self::auditedFields()),
                );
            }

            return $contributor;
        });
    }

    /**
     * @return list<string>
     */
    public static function auditedFields(): array
    {
        return [
            'user_id',
            'name',
            'name_en',
            'slug',
            'designation',
            'bio',
            'profile_media_id',
            'contributor_type',
            'is_active',
        ];
    }
}
