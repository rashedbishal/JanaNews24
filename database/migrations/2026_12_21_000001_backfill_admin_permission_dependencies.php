<?php

use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Enums\StaffRole;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $users = DB::table('users')
            ->where('role', StaffRole::Admin->value)
            ->whereNull('deleted_at')
            ->get(['id']);

        foreach ($users as $user) {
            $held = DB::table('user_permissions')
                ->where('user_id', $user->id)
                ->pluck('permission')
                ->filter(static fn (mixed $permission): bool => is_string($permission))
                ->map(static fn (string $permission): AdminPermission|string => AdminPermission::tryFrom($permission) ?? $permission)
                ->values()
                ->all();

            $withDependencies = AdminPermission::withDependencies(array_values($held));
            $existing = DB::table('user_permissions')
                ->where('user_id', $user->id)
                ->pluck('permission')
                ->all();

            foreach ($withDependencies as $permission) {
                if (! in_array($permission, $existing, true)) {
                    DB::table('user_permissions')->insertOrIgnore([
                        'user_id' => $user->id,
                        'permission' => $permission,
                        'created_at' => now(),
                    ]);
                }
            }
        }
    }

    public function down(): void
    {
        // Intentionally no-op: permission dependency backfill is additive and not reversible.
    }
};
