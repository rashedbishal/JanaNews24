<?php

namespace App\Domains\Audit\Http\Controllers\Admin;

use App\Domains\Audit\Http\Requests\Admin\AuditLogIndexRequest;
use App\Domains\Audit\Models\AuditLog;
use App\Domains\Identity\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Inertia\Inertia;
use Inertia\Response;

class AuditLogController
{
    public function index(AuditLogIndexRequest $request): Response
    {
        $filters = $request->validated();
        $logs = AuditLog::query()
            ->with('user:id,name')
            ->when(
                filled($filters['user_id'] ?? null),
                static fn (Builder $query) => $query->where('user_id', $filters['user_id']),
            )
            ->when(
                filled($filters['action'] ?? null),
                static fn (Builder $query) => $query->where('action', $filters['action']),
            )
            ->when(
                filled($filters['entity_type'] ?? null),
                static fn (Builder $query) => $query->where('entity_type', $filters['entity_type']),
            )
            ->when(
                filled($filters['from'] ?? null),
                static fn (Builder $query) => $query->where(
                    'created_at',
                    '>=',
                    CarbonImmutable::parse($filters['from'], 'Asia/Dhaka')->startOfDay()->utc(),
                ),
            )
            ->when(
                filled($filters['to'] ?? null),
                static fn (Builder $query) => $query->where(
                    'created_at',
                    '<',
                    CarbonImmutable::parse($filters['to'], 'Asia/Dhaka')->addDay()->startOfDay()->utc(),
                ),
            )
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(50)
            ->withQueryString()
            ->through(static fn (AuditLog $log): array => [
                'id' => (int) $log->getKey(),
                'user' => $log->user?->name,
                'action' => $log->action,
                'entity_type' => $log->entity_type,
                'entity_id' => $log->entity_id,
                'created_at' => $log->created_at->toIso8601String(),
            ]);

        return Inertia::render('admin/audit-logs/index', [
            'logs' => $logs,
            'users' => User::query()
                ->orderBy('name')
                ->get(['id', 'name'])
                ->map(static fn (User $user): array => [
                    'id' => (int) $user->getKey(),
                    'name' => $user->name,
                ])
                ->all(),
            'filters' => [
                'user_id' => (string) ($filters['user_id'] ?? ''),
                'action' => (string) ($filters['action'] ?? ''),
                'entity_type' => (string) ($filters['entity_type'] ?? ''),
                'from' => (string) ($filters['from'] ?? ''),
                'to' => (string) ($filters['to'] ?? ''),
            ],
        ]);
    }

    public function show(AuditLog $log): Response
    {
        $log->load('user:id,name');
        $oldValues = $log->old_values ?? [];
        $newValues = $log->new_values ?? [];
        $keys = array_values(array_unique([...array_keys($oldValues), ...array_keys($newValues)]));

        return Inertia::render('admin/audit-logs/show', [
            'log' => [
                'id' => (int) $log->getKey(),
                'user' => $log->user?->name,
                'action' => $log->action,
                'entity_type' => $log->entity_type,
                'entity_id' => $log->entity_id,
                'ip_address' => $log->ip_address,
                'user_agent' => $log->user_agent,
                'created_at' => $log->created_at->toIso8601String(),
            ],
            'diff' => array_map(static function (string|int $key) use ($oldValues, $newValues): array {
                return [
                    'key' => (string) $key,
                    'old' => $oldValues[$key] ?? null,
                    'new' => $newValues[$key] ?? null,
                    'old_exists' => array_key_exists($key, $oldValues),
                    'new_exists' => array_key_exists($key, $newValues),
                ];
            }, $keys),
        ]);
    }
}
