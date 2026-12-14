import type { MouseEvent, PointerEvent } from 'react';
import { useEffect, useRef } from 'react';
import { useDismissibleDetails } from '@/hooks/use-dismissible-details';

// Long enough to cross from the category name to its submenu.
const CLOSE_DELAY = 150;

/**
 * Opens a <details> menu while a mouse is over its wrapper. Touch and keyboard
 * keep opening it by activating the summary.
 */
export function useHoverDetails() {
    const ref = useDismissibleDetails();
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const hovering = useRef(false);

    function cancelClose(): void {
        if (timer.current !== null) {
            clearTimeout(timer.current);
            timer.current = null;
        }
    }

    useEffect(() => cancelClose, []);

    return {
        ref,
        wrapperProps: {
            onPointerEnter(event: PointerEvent): void {
                if (event.pointerType !== 'mouse') {
                    return;
                }

                hovering.current = true;
                cancelClose();
                ref.current?.setAttribute('open', '');
            },
            onPointerLeave(event: PointerEvent): void {
                if (event.pointerType !== 'mouse') {
                    return;
                }

                hovering.current = false;
                cancelClose();
                timer.current = setTimeout(
                    () => ref.current?.removeAttribute('open'),
                    CLOSE_DELAY,
                );
            },
        },
        // A mouse click would otherwise close the menu that hovering opened.
        onSummaryClick: (event: MouseEvent): void => {
            if (hovering.current && event.detail > 0 && ref.current?.open) {
                event.preventDefault();
            }
        },
    };
}
