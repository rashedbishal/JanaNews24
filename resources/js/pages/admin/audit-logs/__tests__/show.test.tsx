import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@inertiajs/react', () => ({
    Head: ({ children }: { children: ReactNode }) => <>{children}</>,
    Link: ({ children, href }: { children: ReactNode; href: string }) => (
        <a href={href}>{children}</a>
    ),
}));

vi.mock('@/i18n', () => ({
    useT: () => ({
        t: (key: string) => key,
        formatDateTime: (value: string) => value,
    }),
}));

import AuditLogShow from '@/pages/admin/audit-logs/show';

describe('AuditLogShow', () => {
    it('renders an unrecognized historical action string verbatim', () => {
        const markup = renderToStaticMarkup(
            <AuditLogShow
                log={{
                    id: 1,
                    user: 'Editor',
                    action: 'staff.2fa.reset',
                    entity_type: 'users',
                    entity_id: 1,
                    ip_address: null,
                    user_agent: null,
                    created_at: null,
                }}
                diff={[]}
            />,
        );

        expect(markup).toContain('staff.2fa.reset');
    });

    it('renders long old and new values as line-wrapped code cards', () => {
        const oldValue = Object.fromEntries(
            Array.from({ length: 50 }, (_, index) => [
                `old-${index}`,
                `long value ${index}`,
            ]),
        );
        const newValue = Object.fromEntries(
            Array.from({ length: 50 }, (_, index) => [
                `new-${index}`,
                `updated value ${index}`,
            ]),
        );
        const markup = renderToStaticMarkup(
            <AuditLogShow
                log={{
                    id: 2,
                    user: 'Editor',
                    action: 'article.updated',
                    entity_type: 'articles',
                    entity_id: 4,
                    ip_address: null,
                    user_agent: null,
                    created_at: null,
                }}
                diff={[
                    {
                        key: 'values',
                        old: oldValue,
                        new: newValue,
                        old_exists: true,
                        new_exists: true,
                    },
                ]}
            />,
        );

        expect(markup.match(/data-admin-code-card/g)).toHaveLength(2);
        expect(markup.match(/data-admin-code-line/g)?.length).toBeGreaterThan(
            100,
        );
        expect(markup).toContain('updated value 49');
    });
});
