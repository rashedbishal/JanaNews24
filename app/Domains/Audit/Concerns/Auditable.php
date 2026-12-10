<?php

namespace App\Domains\Audit\Concerns;

use App\Domains\Audit\Services\AuditLogger;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Event;

trait Auditable
{
    protected static function bootAuditable(): void
    {
        Event::listen('eloquent.created: '.static::class, static function (Model $model): void {
            app(AuditLogger::class)->log(
                'created',
                $model,
                null,
                self::visibleAttributes($model, $model->attributesToArray()),
            );
        });

        Event::listen('eloquent.updated: '.static::class, static function (Model $model): void {
            $changed = array_diff_key($model->getChanges(), array_flip($model->getHidden()));

            if ($changed === []) {
                return;
            }

            $keys = array_fill_keys(array_keys($changed), true);

            app(AuditLogger::class)->log(
                'updated',
                $model,
                self::visibleAttributes($model, array_intersect_key($model->getOriginal(), $keys)),
                self::visibleAttributes($model, array_intersect_key($model->attributesToArray(), $keys)),
            );
        });

        Event::listen('eloquent.deleted: '.static::class, static function (Model $model): void {
            app(AuditLogger::class)->log(
                'deleted',
                $model,
                self::visibleAttributes($model, $model->attributesToArray()),
                null,
            );
        });
    }

    /**
     * @param  array<string, mixed>  $attributes
     * @return array<string, mixed>
     */
    private static function visibleAttributes(Model $model, array $attributes): array
    {
        return array_diff_key($attributes, array_flip($model->getHidden()));
    }
}
