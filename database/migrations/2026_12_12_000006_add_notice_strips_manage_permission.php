<?php

use App\Domains\Identity\Services\PermissionResolver;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::transaction(function (): void {
            $now = now();
            DB::table('permissions')->insertOrIgnore([
                'name' => 'notice_strips.manage',
                'module' => 'notice_strips',
                'action' => 'manage',
                'description' => 'Manage public notice strips',
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            $roleId = DB::table('roles')->where('name', 'super_admin')->value('id');
            $permissionId = DB::table('permissions')
                ->where('name', 'notice_strips.manage')
                ->value('id');

            if ($roleId !== null && $permissionId !== null) {
                DB::table('role_permissions')->insertOrIgnore([
                    'role_id' => $roleId,
                    'permission_id' => $permissionId,
                ]);
                app(PermissionResolver::class)->forgetForRole((int) $roleId);
            }
        });
    }

    public function down(): void
    {
        $permissionId = DB::table('permissions')
            ->where('name', 'notice_strips.manage')
            ->value('id');

        if ($permissionId === null) {
            return;
        }

        $roleIds = DB::table('role_permissions')
            ->where('permission_id', $permissionId)
            ->pluck('role_id');

        DB::transaction(function () use ($permissionId): void {
            DB::table('permissions')->where('id', $permissionId)->delete();
        });

        foreach ($roleIds as $roleId) {
            app(PermissionResolver::class)->forgetForRole((int) $roleId);
        }
    }
};
