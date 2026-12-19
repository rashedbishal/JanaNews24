import { usePage } from '@inertiajs/react';
import type { AdminPermissionName, Auth } from '@/types';

export function useAdminPermissions() {
    const { auth } = usePage<{ auth: Auth }>().props;
    const permissionSet = new Set(auth.permissions ?? []);

    return {
        role: auth.role,
        hasPermission: (permission: AdminPermissionName) =>
            auth.role === 'super_admin' || permissionSet.has(permission),
    };
}
