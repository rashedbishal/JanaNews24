import { usePage } from '@inertiajs/react';
import type { AdminPermissionName, Auth } from '@/types';

export function canAdminPermission(
    auth: unknown,
    permission: AdminPermissionName,
): boolean {
    if (typeof auth !== 'object' || auth === null || !('role' in auth)) {
        return false;
    }

    if (auth.role === 'super_admin') {
        return true;
    }

    return (
        auth.role === 'admin' &&
        'permissions' in auth &&
        Array.isArray(auth.permissions) &&
        auth.permissions.some(
            (candidate) =>
                typeof candidate === 'string' && candidate === permission,
        )
    );
}

export function useAdminPermissions() {
    const auth = usePage<{ auth?: Auth | null }>().props.auth;

    return {
        role: auth?.role ?? null,
        hasPermission: (permission: AdminPermissionName) =>
            canAdminPermission(auth, permission),
    };
}
