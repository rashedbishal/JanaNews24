import { router } from '@inertiajs/react';
import { useEffect } from 'react';

/** After a failed submit, moves focus to the first invalid field. */
export function useFocusFirstError(): void {
    useEffect(
        () =>
            router.on('error', () => {
                // Wait for the errors to render and mark their controls.
                window.setTimeout(() => {
                    document
                        .querySelector<HTMLElement>('[aria-invalid="true"]')
                        ?.focus();
                }, 50);
            }),
        [],
    );
}
