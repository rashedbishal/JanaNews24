import { router } from '@inertiajs/react';
import { useEffect, useRef } from 'react';

/**
 * A native <details> keeps the submenu links in the server-rendered markup;
 * this adds the dismissal behaviour it lacks.
 */
export function useDismissibleDetails() {
    const ref = useRef<HTMLDetailsElement>(null);

    useEffect(() => {
        function close(): void {
            ref.current?.removeAttribute('open');
        }

        function onClick(event: MouseEvent): void {
            const target = event.target as Element;

            // A click elsewhere, or on a link inside the submenu.
            if (!ref.current?.contains(target) || target.closest('a')) {
                close();
            }
        }

        function onKeyDown(event: KeyboardEvent): void {
            if (event.key === 'Escape' && ref.current?.open) {
                const hadFocus = ref.current.contains(document.activeElement);
                close();

                if (hadFocus) {
                    ref.current.querySelector('summary')?.focus();
                }
            }
        }

        function onFocusIn(event: FocusEvent): void {
            if (!ref.current?.contains(event.target as Node)) {
                close();
            }
        }

        document.addEventListener('click', onClick);
        document.addEventListener('keydown', onKeyDown);
        document.addEventListener('focusin', onFocusIn);
        const stopListening = router.on('navigate', close);

        return () => {
            document.removeEventListener('click', onClick);
            document.removeEventListener('keydown', onKeyDown);
            document.removeEventListener('focusin', onFocusIn);
            stopListening();
        };
    }, []);

    return ref;
}
