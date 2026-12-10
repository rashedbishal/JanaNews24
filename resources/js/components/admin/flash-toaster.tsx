import { useEffect } from 'react';
import { toast } from 'sonner';
import type { Flash } from '@/types';

export function FlashToaster({ flash }: { flash: Flash }) {
    useEffect(() => {
        if (flash.success) {
            toast.success(flash.success);
        }

        if (flash.error) {
            toast.error(flash.error);
        }
    }, [flash.error, flash.success]);

    return null;
}
