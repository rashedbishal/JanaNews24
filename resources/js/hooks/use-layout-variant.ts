import { useEffect, useState } from 'react';

export type LayoutVariant = 'split' | 'stacked';

const LARGE_SCREEN_QUERY = '(min-width: 1024px)';

export function useLayoutVariant(): LayoutVariant {
    const [variant, setVariant] = useState<LayoutVariant>(() =>
        typeof window !== 'undefined' &&
        window.matchMedia(LARGE_SCREEN_QUERY).matches
            ? 'split'
            : 'stacked',
    );

    useEffect(() => {
        const mediaQuery = window.matchMedia(LARGE_SCREEN_QUERY);
        const updateVariant = () =>
            setVariant(mediaQuery.matches ? 'split' : 'stacked');

        updateVariant();
        mediaQuery.addEventListener('change', updateVariant);

        return () => mediaQuery.removeEventListener('change', updateVariant);
    }, []);

    return variant;
}
