import { describe, expect, it } from 'vitest';
import { canAdminPermission } from '@/hooks/use-admin-permissions';

describe('canAdminPermission', () => {
    it.each([undefined, null, {}])(
        'denies permissions when auth is missing or malformed',
        (auth) => {
            expect(canAdminPermission(auth, 'articles.view')).toBe(false);
        },
    );

    it('treats a missing, null, empty, or malformed permissions value as no grants', () => {
        expect(
            canAdminPermission(
                { user: null, role: 'admin', permissions: undefined },
                'articles.view',
            ),
        ).toBe(false);
        expect(
            canAdminPermission(
                { user: null, role: 'admin', permissions: null },
                'articles.view',
            ),
        ).toBe(false);
        expect(
            canAdminPermission(
                { user: null, role: 'admin', permissions: [] },
                'articles.view',
            ),
        ).toBe(false);
    });

    it('passes only an explicitly granted permission for a regular admin', () => {
        const auth = {
            user: null,
            role: 'admin' as const,
            permissions: ['articles.view'],
        };

        expect(canAdminPermission(auth, 'articles.view')).toBe(true);
        expect(canAdminPermission(auth, 'articles.create')).toBe(false);
    });

    it('lets only an explicit super_admin role bypass individual grants', () => {
        expect(
            canAdminPermission(
                { user: null, role: 'super_admin', permissions: [] },
                'settings.edit',
            ),
        ).toBe(true);
    });

    it('does not trust grants when the auth role is missing or malformed', () => {
        expect(
            canAdminPermission(
                { permissions: ['articles.view'] },
                'articles.view',
            ),
        ).toBe(false);
        expect(
            canAdminPermission(
                { role: 'unknown', permissions: ['articles.view'] },
                'articles.view',
            ),
        ).toBe(false);
    });
});
