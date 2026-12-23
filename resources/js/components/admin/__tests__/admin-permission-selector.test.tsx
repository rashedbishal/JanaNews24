import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { AdminPermissionOption } from '@/types';

vi.mock('@/components/ui/checkbox', () => ({
    Checkbox: (props: {
        id: string;
        checked: boolean;
        disabled?: boolean;
        'aria-disabled'?: boolean;
        'aria-describedby'?: string;
    }) =>
        createElement('input', {
            ...props,
            type: 'checkbox',
        }),
}));

vi.mock('@/i18n', () => ({
    useT: () => ({
        t: (key: string, params?: Record<string, string | number>) =>
            key === 'adminUsers.requiredBy'
                ? `Required by ${params?.permissions}`
                : params
                  ? `${key}:${Object.values(params).join(',')}`
                  : key,
    }),
}));

import { AdminPermissionSelector } from '@/components/admin/admin-permission-selector';

const permissions: AdminPermissionOption[] = [
    {
        value: 'articles.view',
        module: 'articles',
        translation_key: 'permissions.articles.view',
        sensitive: false,
        requires: [],
    },
    {
        value: 'articles.create',
        module: 'articles',
        translation_key: 'permissions.articles.create',
        sensitive: false,
        requires: ['articles.view'],
    },
];

function render(node: ReactNode): string {
    return renderToStaticMarkup(createElement('div', null, node));
}

describe('AdminPermissionSelector', () => {
    it('marks dependency-locked rows as disabled and provides their reason accessibly', () => {
        const markup = render(
            createElement(AdminPermissionSelector, {
                permissions,
                selected: ['articles.view', 'articles.create'],
                onChange: () => undefined,
            }),
        );

        expect(markup).toContain('<fieldset');
        expect(markup).toContain('<legend>');
        expect(markup).toContain('aria-disabled="true"');
        expect(markup).toContain('Required by');
        expect(markup).toContain(
            'aria-describedby="permission-lock-articles.view"',
        );
    });
});
