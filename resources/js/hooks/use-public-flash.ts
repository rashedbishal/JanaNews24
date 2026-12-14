import { router, usePage } from '@inertiajs/react';
import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import type { PageProps } from '@/types/ui';

// Above the bottom navigation and sticky ad, and long enough to read Bangla.
const OPTIONS = { position: 'top-center', duration: 8000 } as const;

function announce(flash: PageProps['flash'] | undefined): void {
    if (flash?.success) {
        toast.success(flash.success, OPTIONS);
    }

    if (flash?.error) {
        toast.error(flash.error, OPTIONS);
    }
}

/** Shows the server's flash message on public and reader pages. */
export function usePublicFlash(): void {
    const initialFlash = useRef(usePage<PageProps>().props.flash);

    useEffect(() => {
        // A full page load, such as a newsletter link from an email. The delay
        // lets the client-only toaster mount first.
        const timer = window.setTimeout(
            () => announce(initialFlash.current),
            300,
        );
        const stopListening = router.on('success', (event) => {
            announce((event.detail.page.props as unknown as PageProps).flash);
        });

        return () => {
            window.clearTimeout(timer);
            stopListening();
        };
    }, []);
}
