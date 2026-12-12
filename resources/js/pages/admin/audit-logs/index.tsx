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

function formatDate(value: string | null): string {
    return value
        ? new Date(value).toLocaleString('bn-BD', { timeZone: 'Asia/Dhaka' })
        : '—';
}

export default function AuditLogsIndex({ logs, users, filters }: Props) {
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
            <Head title="অডিট লগ" />
            <div className="space-y-6">
                <PageHeader
                    title="অডিট লগ"
                    description="কর্মী ও সিস্টেমের পরিবর্তনের ইতিহাস দেখুন। লগ সম্পাদনা বা মুছে ফেলা যায় না।"
                />

                <form
                    onSubmit={applyFilters}
                    className="flex flex-wrap items-end gap-3"
                >
                    <label className="grid gap-2 text-sm">
                        ব্যবহারকারী
                        <select
                            value={userId}
                            onChange={(event) => setUserId(event.target.value)}
                            className="h-9 min-w-48 rounded-md border bg-background px-3"
                        >
                            <option value="">সব ব্যবহারকারী</option>
                            {users.map((user) => (
                                <option key={user.id} value={user.id}>
                                    {user.name}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="grid gap-2 text-sm">
                        অ্যাকশন
                        <Input
                            value={action}
                            onChange={(event) => setAction(event.target.value)}
                            maxLength={60}
                            placeholder="যেমন: updated"
                        />
                    </label>
                    <label className="grid gap-2 text-sm">
                        সত্তা
                        <Input
                            value={entityType}
                            onChange={(event) =>
                                setEntityType(event.target.value)
                            }
                            maxLength={100}
                            placeholder="যেমন: articles"
                        />
                    </label>
                    <label className="grid gap-2 text-sm">
                        থেকে
                        <Input
                            type="date"
                            value={from}
                            onChange={(event) => setFrom(event.target.value)}
                        />
                    </label>
                    <label className="grid gap-2 text-sm">
                        পর্যন্ত
                        <Input
                            type="date"
                            value={to}
                            onChange={(event) => setTo(event.target.value)}
                        />
                    </label>
                    <Button type="submit">ফিল্টার</Button>
                </form>

                {logs.data.length ? (
                    <>
                        <div className="overflow-x-auto rounded-md border">
                            <table className="w-full min-w-[760px] text-sm">
                                <thead className="bg-muted/50 text-left">
                                    <tr>
                                        <th className="p-3">সময়</th>
                                        <th className="p-3">ব্যবহারকারী</th>
                                        <th className="p-3">অ্যাকশন</th>
                                        <th className="p-3">সত্তা</th>
                                        <th className="p-3">আইডি</th>
                                        <th className="p-3">বিস্তারিত</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {logs.data.map((log) => (
                                        <tr key={log.id} className="border-t">
                                            <td className="p-3">
                                                {formatDate(log.created_at)}
                                            </td>
                                            <td className="p-3">
                                                {log.user ?? 'সিস্টেম'}
                                            </td>
                                            <td className="p-3">
                                                {log.action}
                                            </td>
                                            <td className="p-3">
                                                {log.entity_type}
                                            </td>
                                            <td className="p-3">
                                                {log.entity_id ?? '—'}
                                            </td>
                                            <td className="p-3">
                                                <Link
                                                    href={auditLogShow(log.id)}
                                                    className="text-primary underline-offset-4 hover:underline"
                                                >
                                                    দেখুন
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
                        title="কোনো অডিট লগ নেই"
                        description="নির্বাচিত ফিল্টারে কোনো পরিবর্তনের তথ্য পাওয়া যায়নি।"
                        icon={ClipboardList}
                    />
                )}
            </div>
        </>
    );
}
