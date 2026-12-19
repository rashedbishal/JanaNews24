import { router } from '@inertiajs/react';
import { useEffect, useId, useRef, useState, type HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

// Skips hidden helpers: honeypots and the native input behind Radix controls.
const CONTROL =
    'input:not([type=hidden]):not([tabindex="-1"]), select, textarea, [role=checkbox], [role=textbox]';

/** The control an error belongs to: the nearest one before the message. */
function controlFor(message: Element): Element | null {
    for (
        let sibling = message.previousElementSibling;
        sibling;
        sibling = sibling.previousElementSibling
    ) {
        const control = sibling.matches(CONTROL)
            ? sibling
            : sibling.querySelector(CONTROL);

        if (control) {
            return control;
        }
    }

    return null;
}

/**
 * Announces a field error and links it to its control, so callers only have to
 * render it after the control.
 */
export default function InputError({
    message,
    className = '',
    ...props
}: HTMLAttributes<HTMLParagraphElement> & { message?: string }) {
    const ref = useRef<HTMLParagraphElement>(null);
    const id = useId();
    // Bumped after every failed submit. A screen reader only announces an alert
    // that is newly added, so an unchanged message must be re-added each time.
    const [attempt, setAttempt] = useState(0);

    useEffect(
        () => router.on('error', () => setAttempt((count) => count + 1)),
        [],
    );

    useEffect(() => {
        const control = ref.current && controlFor(ref.current);

        if (!control) {
            return;
        }

        const describedBy = () =>
            (control.getAttribute('aria-describedby') ?? '')
                .split(' ')
                .filter((value) => value !== '' && value !== id);

        control.setAttribute(
            'aria-describedby',
            [...describedBy(), id].join(' '),
        );
        control.setAttribute('aria-invalid', 'true');

        return () => {
            const remaining = describedBy();

            if (remaining.length > 0) {
                control.setAttribute('aria-describedby', remaining.join(' '));
            } else {
                control.removeAttribute('aria-describedby');
                control.removeAttribute('aria-invalid');
            }
        };
    }, [id, message]);

    return message ? (
        <p
            {...props}
            key={attempt}
            ref={ref}
            id={id}
            role="alert"
            className={cn('text-sm text-red-600 dark:text-red-400', className)}
        >
            {message}
        </p>
    ) : null;
}
