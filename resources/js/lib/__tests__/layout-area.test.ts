import { describe, expect, it } from 'vitest';
import {
    attachAdminLayout,
    layoutArea,
    syncDocumentThemeScope,
} from '@/lib/layout-area';

describe('layoutArea', () => {
    it.each([
        ['public/home', 'public'],
        ['reader/login', 'public'],
        ['public/errors/404', 'none'],
        ['admin/auth/login', 'auth'],
        ['admin/dashboard', 'admin'],
        ['admin/articles/index', 'admin'],
        ['welcome', 'app'],
    ])('%s uses the %s layout', (page, area) => {
        expect(layoutArea(page)).toBe(area);
    });

    it('attaches the admin layout to resolved admin pages only', () => {
        const adminLayout = { name: 'admin-layout' };
        const dashboard: { layout?: unknown } = {};
        const login: { layout?: unknown } = {
            layout: { title: 'auth.loginTitle' },
        };

        expect(
            attachAdminLayout('admin/dashboard', dashboard, adminLayout).layout,
        ).toBe(adminLayout);
        expect(
            attachAdminLayout('admin/auth/login', login, adminLayout).layout,
        ).toEqual({ title: 'auth.loginTitle' });
    });

    it('updates document theme scopes as navigation crosses app areas', () => {
        const classes = new Set<string>();
        const classList = {
            toggle: (token: string, force = !classes.has(token)) => {
                if (force) {
                    classes.add(token);
                } else {
                    classes.delete(token);
                }

                return classes.has(token);
            },
        };

        syncDocumentThemeScope('admin/auth/login', classList);
        expect(classes.has('public-site')).toBe(false);
        expect(classes.has('admin-theme')).toBe(false);

        syncDocumentThemeScope('admin/dashboard', classList);
        expect(classes.has('admin-theme')).toBe(true);
        expect(classes.has('public-site')).toBe(false);

        syncDocumentThemeScope('public/home', classList);
        expect(classes.has('admin-theme')).toBe(false);
        expect(classes.has('public-site')).toBe(true);
    });
});
