import { selectClass } from '@/lib/control-styles';
import { useState, type FormEvent } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { ClipboardList } from 'lucide-react';
import { EmptyState } from '@/components/admin/empty-state';
import { PageHeader } from '@/components/admin/page-header';
import { Pagination } from '@/components/admin/pagination';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    index as auditLogsIndex,
    show as auditLogShow,
} from '@/routes/admin/audit-logs';
import type { Paginated } from '@/types';
import { useT } from '@/i18n';
import { useInitials } from '@/hooks/use-initials';
import { formatRelativeTime } from '@/lib/relative-time';
import { auditActionTone } from '@/lib/audit-presentation';

type AuditLog = {
    id: number;
    user: string | null;
    action: string;
    entity_type: string;
    entity_id: number | null;
    created_at: string | null;
};

type Props = {
    logs: Paginated<AuditLog>;
    users: { id: number; name: string }[];
    filters: {
        user_id: string;
        action: string;
        entity_type: string;
        from: string;
        to: string;
    };
};

export default function AuditLogsIndex({ logs, users, filters }: Props) {
    const { t, locale, formatDateTime } = useT();
    const getInitials = useInitials();
    const [userId, setUserId] = useState(filters.user_id);
    const [action, setAction] = useState(filters.action);
    const [entityType, setEntityType] = useState(filters.entity_type);
    const [from, setFrom] = useState(filters.from);
    const [to, setTo] = useState(filters.to);

    function applyFilters(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        router.get(
            auditLogsIndex().url,
            {
                user_id: userId,
                action,
                entity_type: entityType,
                from,
                to,
            },
            { preserveState: true, replace: true },
        );
    }

    return (
        <>
            <Head title={t('audit.message_e52878cef4')} />
            <div className="space-y-6" data-admin-audit-logs>
                <PageHeader
                    title={t('audit.message_e52878cef4')}
                    description={t('audit.message_e084d7de58')}
                />

                <form onSubmit={applyFilters} data-admin-audit-filter-card>
                    <label className="grid gap-2 text-sm">
                        {t('audit.message_142b4b1c02')}
                        <select
                            value={userId}
                            onChange={(event) => setUserId(event.target.value)}
                            className={selectClass}
                        >
                            <option value="">
                                {t('audit.message_e5fdb66e0a')}
                            </option>
                            {users.map((user) => (
                                <option key={user.id} value={user.id}>
                                    {user.name}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="grid gap-2 text-sm">
                        {t('audit.message_b57258050d')}
                        <Input
                            value={action}
                            onChange={(event) => setAction(event.target.value)}
                            maxLength={60}
                            placeholder={t('audit.message_4b8246f9ae')}
                        />
                    </label>
                    <label className="grid gap-2 text-sm">
                        {t('audit.message_5ef5155835')}
                        <Input
                            value={entityType}
                            onChange={(event) =>
                                setEntityType(event.target.value)
                            }
                            maxLength={100}
                            placeholder={t('audit.message_db5cf2c8fb')}
                        />
                    </label>
                    <label className="grid gap-2 text-sm">
                        {t('audit.message_ca5c24bfb7')}
                        <Input
                            type="date"
                            value={from}
                            onChange={(event) => setFrom(event.target.value)}
                        />
                    </label>
                    <label className="grid gap-2 text-sm">
                        {t('audit.message_71eaae2725')}
                        <Input
                            type="date"
                            value={to}
                            onChange={(event) => setTo(event.target.value)}
                        />
                    </label>
                    <Button type="submit">
                        {t('audit.message_26b1473717')}
                    </Button>
                </form>

                {logs.data.length ? (
                    <>
                        <div data-admin-audit-table>
                            <table>
                                <thead>
                                    <tr>
                                        <th className="p-3">
                                            {t('audit.message_74bc553921')}
                                        </th>
                                        <th className="p-3">
                                            {t('audit.message_142b4b1c02')}
                                        </th>
                                        <th className="p-3">
                                            {t('audit.message_b57258050d')}
                                        </th>
                                        <th className="p-3">
                                            {t('audit.message_5ef5155835')}
                                        </th>
                                        <th className="p-3">
                                            {t('audit.message_a0358a9217')}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {logs.data.map((log) => (
                                        <tr key={log.id} className="border-t">
                                            <td className="p-3">
                                                {log.created_at ? (
                                                    <time
                                                        title={formatDateTime(
                                                            log.created_at,
                                                        )}
                                                    >
                                                        {formatRelativeTime(
                                                            log.created_at,
                                                            locale,
                                                        )}
                                                    </time>
                                                ) : (
                                                    '—'
                                                )}
                                            </td>
                                            <td className="p-3">
                                                <span data-admin-audit-actor>
                                                    <span
                                                        data-admin-audit-avatar
                                                        aria-hidden="true"
                                                    >
                                                        {log.user
                                                            ? getInitials(
                                                                  log.user,
                                                              )
                                                            : '—'}
                                                    </span>
                                                    <span>
                                                        {log.user ??
                                                            t(
                                                                'audit.message_6afbd4d3af',
                                                            )}
                                                    </span>
                                                </span>
                                            </td>
                                            <td className="p-3">
                                                <span
                                                    data-admin-audit-action
                                                    data-tone={auditActionTone(
                                                        log.action,
                                                    )}
                                                >
                                                    {log.action}
                                                </span>
                                            </td>
                                            <td className="p-3">
                                                <span data-admin-entity-chip>
                                                    {log.entity_type
                                                        .split('\\')
                                                        .pop()}
                                                    {log.entity_id !== null &&
                                                        ` #${log.entity_id}`}
                                                </span>
                                            </td>
                                            <td className="p-3">
                                                <Link
                                                    href={auditLogShow(log.id)}
                                                    data-admin-audit-details
                                                    className="text-primary underline-offset-4 hover:underline"
                                                >
                                                    {t(
                                                        'audit.message_cb62dd7762',
                                                    )}
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <Pagination {...logs} />
                    </>
                ) : (
                    <EmptyState
                        title={t('audit.message_db7955a5b5')}
                        description={t('audit.message_1b8b2dcdc4')}
                        icon={ClipboardList}
                    />
                )}
            </div>
        </>
    );
}
