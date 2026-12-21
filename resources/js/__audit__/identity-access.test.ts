import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { canAdminPermission } from '@/hooks/use-admin-permissions';

const auditEnabled = process.env.RUN_AUDIT_TESTS === '1';

describe.skipIf(!auditEnabled)(
    '57F gated identity and access frontend audit',
    () => {
        it('allows only super_admin or explicit regular-admin grants', () => {
            expect(
                canAdminPermission(
                    {
                        role: 'admin',
                        permissions: ['articles.view'],
                    },
                    'articles.view',
                ),
            ).toBe(true);
            expect(
                canAdminPermission(
                    {
                        role: 'admin',
                        permissions: ['articles.view'],
                    },
                    'articles.create',
                ),
            ).toBe(false);
            expect(
                canAdminPermission(
                    {
                        role: 'super_admin',
                        permissions: [],
                    },
                    'settings.edit',
                ),
            ).toBe(true);
        });

        it('keeps the admin shell and permission-aware navigation source', () => {
            const layout = readFileSync(
                'resources/js/layouts/admin-layout.tsx',
                'utf8',
            );
            const permissions = readFileSync(
                'resources/js/hooks/use-admin-permissions.ts',
                'utf8',
            );

            expect(layout).toContain('<Sidebar');
            expect(layout).toContain('moduleItems');
            expect(permissions).toContain("auth.role === 'super_admin'");
            expect(permissions).toContain('auth.permissions.some');
        });

        it('keeps auth props present in the first dashboard response test', () => {
            const source = readFileSync(
                'tests/Feature/Auth/AdminInertiaLoginTest.php',
                'utf8',
            );

            expect(source).toContain("['props']['auth']");
            expect(source).toContain("['props']['adminLocale']");
            expect(source).toContain("['props']['notificationFeed']");
        });
    },
);
