import { useEffect } from 'react';
import { toast } from 'sonner';

type FlashSource = Record<string, unknown> | null;

/**
 * Shows the server's flash message once per response. `flash` must be the
 * object Inertia provides (stable between renders, new for each response),
 * not a copy rebuilt on every render.
 */
export function FlashToaster({ flash }: { flash: FlashSource }) {
    useEffect(() => {
        if (typeof flash?.success === 'string' && flash.success !== '') {
            toast.success(flash.success);
        }

        if (typeof flash?.error === 'string' && flash.error !== '') {
            toast.error(flash.error);
        }
    }, [flash]);

    return null;
}
