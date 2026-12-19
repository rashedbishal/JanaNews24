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
});
