import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { AdminPageErrorBoundary } from '@/components/admin/admin-page-error-boundary';
import { TooltipProvider } from '@/components/ui/tooltip';

const pageState = vi.hoisted(() => ({
    props: {} as Record<string, unknown>,
    url: '/admin',
}));

vi.mock('@inertiajs/react', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@inertiajs/react')>();
    const React = await import('react');

    return {
        ...actual,
        Link: ({ children }: { children: React.ReactNode }) =>
            React.createElement('a', null, children),
        router: {
            on: () => () => {},
            patch: () => {},
            post: () => {},
        },
        usePage: () => ({ props: pageState.props, url: pageState.url }),
    };
});

import AdminLayout from '@/layouts/admin-layout';

function renderAdminLayout(
    children: ReactNode = createElement('div', null, 'dashboard page content'),
): string {
    return renderToStaticMarkup(
        createElement(TooltipProvider, {
            delayDuration: 0,
            children: createElement(AdminLayout, { children }),
        }),
    );
}

describe('AdminLayout', () => {
    it.each([
        ['missing auth', undefined],
        ['admin with undefined permissions', { role: 'admin' }],
        ['admin with null permissions', { role: 'admin', permissions: null }],
        ['admin with no permissions', { role: 'admin', permissions: [] }],
        ['super admin with undefined permissions', { role: 'super_admin' }],
        [
            'super admin with null permissions',
            { role: 'super_admin', permissions: null },
        ],
        [
            'super admin with no permissions',
            { role: 'super_admin', permissions: [] },
        ],
    ])('always renders the shell with %s', (_description, auth) => {
        pageState.props = {
            adminLocale: 'en',
            app: { name: 'JanaNews24' },
            auth,
            flash: { success: null, error: null },
            url: '/admin',
        };

        const markup = renderAdminLayout();

        expect(markup).toContain('data-slot="sidebar-wrapper"');
        expect(markup).toContain('JanaNews24');
        expect(markup).toContain('Show or hide sidebar');
        expect(markup).toContain('dashboard page content');
    });

    it('keeps the existing shell when page content is replaced by the error fallback', () => {
        pageState.props = {
            adminLocale: 'en',
            app: { name: 'JanaNews24' },
            auth: undefined,
            flash: { success: null, error: null },
            url: '/admin',
        };
        const boundary = new AdminPageErrorBoundary({
            children: createElement('div', null, 'broken content'),
            fallback: createElement('div', null, 'page error fallback'),
        });
        boundary.state = AdminPageErrorBoundary.getDerivedStateFromError(
            new Error('test page error'),
        );

        const markup = renderAdminLayout(boundary.render());
        expect(markup).toContain('page error fallback');
        expect(markup).not.toContain('broken content');
        expect(markup).toContain('data-slot="sidebar-wrapper"');
        expect(markup).toContain('JanaNews24');
    });

    it('renders the shell with the first authenticated dashboard response props', () => {
        pageState.props = {
            adminLocale: 'en',
            app: { name: 'JanaNews24' },
            auth: {
                user: {
                    id: 5,
                    name: 'Super Admin',
                    email: 'admin@example.test',
                    avatar: null,
                    designation: null,
                },
                role: 'super_admin',
                permissions: [],
            },
            flash: { success: null, error: null },
            notificationFeed: null,
            url: '/admin',
        };

        const markup = renderAdminLayout(
            createElement('div', null, 'dashboard page content'),
        );

        expect(markup).toContain('data-slot="sidebar-wrapper"');
        expect(markup).toContain('JanaNews24');
        expect(markup).toContain('dashboard page content');
    });
});
