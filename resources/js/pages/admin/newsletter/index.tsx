import { selectClass } from '@/lib/control-styles';
import { useState, type FormEvent } from 'react';
import { Head, router } from '@inertiajs/react';
import { Download, Mail } from 'lucide-react';
import { EmptyState } from '@/components/admin/empty-state';
import { PageHeader } from '@/components/admin/page-header';
import { Pagination } from '@/components/admin/pagination';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    exportMethod as exportSubscribers,
    index as newsletterIndex,
} from '@/routes/admin/newsletter';
import type { Paginated } from '@/types';
import { useT, type TranslationKey } from '@/i18n';
import { useAdminPermissions } from '@/hooks/use-admin-permissions';

type Subscriber = {
    id: number;
    email: string;
    name: string | null;
    status: 'active' | 'pending' | 'unsubscribed';
    status_label: string;
    consented_at: string | null;
    confirmed_at: string | null;
    unsubscribed_at: string | null;
};

type Props = {
    subscribers: Paginated<Subscriber>;
    filters: { status: string; search: string };
};

export default function NewsletterIndex({ subscribers, filters }: Props) {
    const { t, formatDateTime } = useT();
    const { hasPermission } = useAdminPermissions();
    const statuses = [
        { value: 'all', label: t('common.all') },
        { value: 'active', label: t('newsletter.status.active') },
        { value: 'pending', label: t('newsletter.status.pending') },
        { value: 'unsubscribed', label: t('newsletter.status.unsubscribed') },
    ];
    const subscriberStatusKeys: Record<Subscriber['status'], TranslationKey> = {
        active: 'newsletter.status.active',
        pending: 'newsletter.status.pending',
        unsubscribed: 'newsletter.status.unsubscribed',
    };
    const [status, setStatus] = useState(filters.status);
    const [search, setSearch] = useState(filters.search);

    function applyFilters(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        router.get(
            newsletterIndex().url,
            { status, search },
            { preserveState: true, replace: true },
        );
    }

    const exportUrl = exportSubscribers({
        query: { status: filters.status, search: filters.search },
    }).url;

    return (
        <>
            <Head title={t('newsletter.message_3172046419')} />
            <div data-admin-newsletter className="space-y-6">
                <PageHeader
                    title={t('newsletter.message_3172046419')}
                    description={t('newsletter.message_2d7dc50035')}
                    actions={
                        hasPermission('newsletter.export') ? (
                            <Button
                                asChild
                                variant="ghost"
                                data-admin-newsletter-export
                            >
                                <a href={exportUrl}>
                                    <Download />
                                    {t('newsletter.message_f9cb96a279')}
                                </a>
                            </Button>
                        ) : undefined
                    }
                />

                <form
                    data-admin-newsletter-filters
                    onSubmit={applyFilters}
                    className="flex flex-wrap items-end gap-3"
                >
                    <label className="grid gap-2 text-sm">
                        {t('newsletter.message_debe9867ef')}
                        <select
                            value={status}
                            onChange={(event) => setStatus(event.target.value)}
                            className={selectClass}
                        >
                            {statuses.map((item) => (
                                <option key={item.value} value={item.value}>
                                    {item.label}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="grid gap-2 text-sm">
                        {t('newsletter.message_0db2b16c05')}
                        <Input
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            maxLength={100}
                        />
                    </label>
                    <Button type="submit">
                        {t('newsletter.message_8a2bbba98d')}
                    </Button>
                </form>

                {subscribers.data.length > 0 ? (
                    <>
                        <div
                            data-admin-newsletter-table
                            className="overflow-x-auto rounded-md border"
                        >
                            <table className="w-full min-w-[760px] text-sm">
                                <thead className="bg-muted/50 text-left">
                                    <tr>
                                        <th className="p-3">
                                            {t('newsletter.message_2d82bc10d2')}
                                        </th>
                                        <th className="p-3">
                                            {t('newsletter.message_dc7c4980f4')}
                                        </th>
                                        <th className="p-3">
                                            {t('newsletter.message_debe9867ef')}
                                        </th>
                                        <th className="p-3">
                                            {t('newsletter.message_8b8e42e682')}
                                        </th>
                                        <th className="p-3">
                                            {t('newsletter.message_c347dc354a')}
                                        </th>
                                        <th className="p-3">
                                            {t('newsletter.message_b6b8536c34')}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {subscribers.data.map((subscriber) => (
                                        <tr
                                            key={subscriber.id}
                                            data-admin-newsletter-row
                                            className="border-t"
                                        >
                                            <td className="p-3">
                                                {subscriber.email}
                                            </td>
                                            <td className="p-3">
                                                {subscriber.name ?? '—'}
                                            </td>
                                            <td className="p-3">
                                                <span
                                                    data-admin-newsletter-status={
                                                        subscriber.status
                                                    }
                                                >
                                                    {t(
                                                        subscriberStatusKeys[
                                                            subscriber.status
                                                        ],
                                                    )}
                                                </span>
                                            </td>
                                            <td className="p-3">
                                                {subscriber.consented_at
                                                    ? formatDateTime(
                                                          subscriber.consented_at,
                                                      )
                                                    : '—'}
                                            </td>
                                            <td className="p-3">
                                                {subscriber.confirmed_at
                                                    ? formatDateTime(
                                                          subscriber.confirmed_at,
                                                      )
                                                    : '—'}
                                            </td>
                                            <td className="p-3">
                                                {subscriber.unsubscribed_at
                                                    ? formatDateTime(
                                                          subscriber.unsubscribed_at,
                                                      )
                                                    : '—'}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <Pagination {...subscribers} />
                    </>
                ) : (
                    <EmptyState
                        title={t('newsletter.message_f4025c11e9')}
                        description={t('newsletter.message_b270983210')}
                        icon={Mail}
                    />
                )}
            </div>
        </>
    );
}
