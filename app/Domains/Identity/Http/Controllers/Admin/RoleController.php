<?php

namespace App\Domains\Identity\Http\Controllers\Admin;

use App\Domains\Identity\Actions\UpdateRolePermissions;
use App\Domains\Identity\Http\Requests\Admin\RoleUpdateRequest;
use App\Domains\Identity\Models\Permission;
use App\Domains\Identity\Models\Role;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class RoleController
{
    public function index(): Response
    {
        $roles = Role::query()
            ->withCount(['permissions', 'users'])
            ->orderBy('name')
            ->get()
            ->map(static fn (Role $role): array => [
                'id' => $role->getKey(),
                'name' => $role->name,
                'display_name' => $role->display_name,
                'description' => $role->description,
                'is_system' => $role->is_system,
                'permissions_count' => $role->permissions_count,
                'users_count' => $role->users_count,
            ]);

        return Inertia::render('admin/roles/index', ['roles' => $roles]);
    }

    public function edit(Role $role): Response
    {
        $role->load('permissions:id,name');
        $permissionGroups = Permission::query()
            ->orderBy('module')
            ->orderBy('action')
            ->get(['id', 'name', 'module', 'action', 'description'])
            ->groupBy('module')
            ->map(static fn ($permissions) => $permissions->map(
                static fn (Permission $permission): array => [
                    'id' => $permission->getKey(),
                    'name' => $permission->name,
                    'action' => $permission->action,
                    'description' => $permission->description,
                ],
            )->values())
            ->all();

        return Inertia::render('admin/roles/edit', [
            'role' => [
                'id' => $role->getKey(),
                'name' => $role->name,
                'display_name' => $role->display_name,
                'description' => $role->description,
                'is_system' => $role->is_system,
                'permission_ids' => $role->permissions->modelKeys(),
            ],
            'permissionGroups' => $permissionGroups,
        ]);
    }

    public function update(
        RoleUpdateRequest $request,
        Role $role,
        UpdateRolePermissions $updateRolePermissions,
    ): RedirectResponse {
        $validated = $request->validated();
        $updateRolePermissions->handle($role, array_values($validated['permission_ids'] ?? []));

        return to_route('admin.roles.edit', $role)->with('success', 'ভূমিকার অনুমতিগুলো হালনাগাদ হয়েছে।');
    }
}
