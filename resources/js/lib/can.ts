import { useCallback } from 'react';
import { usePage } from '@inertiajs/react';

export function useCan(): (permission: string) => boolean {
    const permissions = usePage().props.auth.permissions;

    return useCallback(
        (permission: string) => permissions.includes(permission),
        [permissions],
    );
}
