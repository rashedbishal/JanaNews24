import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    appearance: 'light' as 'light' | 'dark',
    updateAppearance: vi.fn(),
}));

vi.mock('@/hooks/use-appearance', () => ({
    useAppearance: () => ({
        resolvedAppearance: mocks.appearance,
        updateAppearance: mocks.updateAppearance,
    }),
}));

vi.mock('@/i18n', () => ({
    useT: () => ({
        t: (key: string) => key,
    }),
}));

import { AdminThemeToggle } from '@/components/admin/admin-theme-toggle';

describe('admin theme toggle', () => {
    it('renders labeled light and dark mode options with the active value pressed', () => {
        mocks.appearance = 'light';
        const markup = renderToStaticMarkup(createElement(AdminThemeToggle));

        expect(markup).toContain('aria-label="common.theme.toLight"');
        expect(markup).toContain('aria-label="common.theme.toDark"');
        expect(markup).toContain('aria-checked="true"');
        expect(markup).toContain('aria-checked="false"');
        expect(markup).toContain('data-admin-theme-toggle');
        expect(markup).not.toContain('data-slot="tooltip"');

        mocks.appearance = 'dark';
        const darkMarkup = renderToStaticMarkup(
            createElement(AdminThemeToggle),
        );
        expect(darkMarkup.match(/aria-checked="true"/g)).toHaveLength(1);
    });
});
