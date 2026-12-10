import type { ReactNode } from 'react';
import { useCan } from '@/lib/can';

type Props = {
    perm: string;
    children: ReactNode;
    fallback?: ReactNode;
};

export function PermissionGate({ perm, children, fallback = null }: Props) {
    const can = useCan();

    return can(perm) ? children : fallback;
}
