import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';

vi.mock('@inertiajs/react', () => ({
    Head: () => null,
    Link: ({ href, children }: { href: string; children: ReactNode }) => (
        <a href={href}>{children}</a>
    ),
    Form: ({ children }: { children: (state: unknown) => ReactNode }) => (
        <form>{children({ processing: false, errors: {} })}</form>
    ),
    router: {
        delete: vi.fn(),
    },
}));

vi.mock('@/i18n', () => ({
    useT: () => ({
        t: (key: string) => key,
    }),
}));

vi.mock('@/hooks/use-admin-permissions', () => ({
    useAdminPermissions: () => ({
        hasPermission: () => true,
    }),
}));

vi.mock('@/components/admin/unsaved-changes', () => ({
    TrackFormChanges: () => null,
}));

vi.mock('@/components/admin/media-picker', () => ({
    MediaPicker: () => null,
}));

vi.mock('@/components/admin/sortable-list', () => ({
    SortableList: ({
        items,
        renderItem,
    }: {
        items: unknown[];
        renderItem: (item: unknown) => ReactNode;
    }) => <div>{items.map((item) => renderItem(item))}</div>,
}));

vi.mock('@/components/admin/confirm-dialog', () => ({
    ConfirmDialog: ({ trigger }: { trigger: ReactNode }) => (
        <div data-confirm="delete">{trigger}</div>
    ),
}));

vi.mock(
    '@/actions/App/Domains/Taxonomy/Http/Controllers/Admin/CategoryController',
    () => ({
        default: {
            edit: ({ category }: { category: number }) =>
                `/admin/categories/${category}/edit`,
            update: {
                form: () => ({ action: '/admin/categories/1', method: 'put' }),
            },
            store: {
                form: () => ({ action: '/admin/categories', method: 'post' }),
            },
        },
    }),
);

vi.mock('@/routes/admin/categories', () => ({
    create: () => '/admin/categories/create',
    destroy: {
        url: ({ category }: { category: number }) =>
            `/admin/categories/${category}`,
    },
    reorder: { url: () => '/admin/categories/reorder' },
}));

import CategoriesIndex from '@/pages/admin/categories/index';
import { CategoryForm } from '@/components/admin/category-form';

describe('58A category system-view UI protection', () => {
    it('shows the System badge and hides Delete for system-view categories while keeping Delete for unused editorial ones', () => {
        const html = renderToStaticMarkup(
            <CategoriesIndex
                categories={[
                    {
                        id: 1,
                        parent_id: null,
                        name: 'Home',
                        name_en: 'Home',
                        slug: 'home',
                        kind: 'system_view',
                        kind_label: 'System view',
                        route_key: 'home',
                        display_order: 1,
                        show_in_menu: true,
                        is_active: true,
                        is_system: true,
                        can_delete: false,
                    },
                    {
                        id: 2,
                        parent_id: null,
                        name: 'Editorial',
                        name_en: 'Editorial',
                        slug: 'editorial',
                        kind: 'editorial',
                        kind_label: 'Editorial category',
                        route_key: null,
                        display_order: 2,
                        show_in_menu: true,
                        is_active: true,
                        is_system: false,
                        can_delete: true,
                    },
                ]}
            />,
        );

        expect(html).toContain('categories.systemBadge');
        expect((html.match(/data-confirm="delete"/g) ?? []).length).toBe(1);
    });

    it('disables kind, route_key, parent_id, and slug inputs when editing a system-view category', () => {
        const html = renderToStaticMarkup(
            <CategoryForm
                category={{
                    id: 1,
                    parent_id: null,
                    name: 'Home',
                    name_en: 'Home',
                    slug: 'home',
                    description: null,
                    image_media_id: null,
                    kind: 'system_view',
                    route_key: 'home',
                    show_in_menu: true,
                    is_active: true,
                }}
                parentOptions={[{ id: 2, label: 'News' }]}
                imageOptions={[]}
            />,
        );

        expect(html).toContain('categories.systemFieldsLocked');
        expect(html).toMatch(
            /<input(?=[^>]*id="slug")(?=[^>]*disabled="")[^>]*>/,
        );
        expect(html).toMatch(
            /<select(?=[^>]*id="kind")(?=[^>]*disabled="")[^>]*>/,
        );
        expect(html).toMatch(
            /<select(?=[^>]*id="parent_id")(?=[^>]*disabled="")[^>]*>/,
        );
        expect(html).toMatch(
            /<select(?=[^>]*id="route_key")(?=[^>]*disabled="")[^>]*>/,
        );
        expect(html).toMatch(
            /<input[^>]*type="hidden"[^>]*name="kind"[^>]*value="system_view"/,
        );
        expect(html).toMatch(
            /<input[^>]*type="hidden"[^>]*name="route_key"[^>]*value="home"/,
        );
        expect(html).toMatch(
            /<input[^>]*type="hidden"[^>]*name="slug"[^>]*value="home"/,
        );
    });
});
