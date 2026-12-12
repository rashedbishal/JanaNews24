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

const statuses = [
    { value: 'all', label: 'সব' },
    { value: 'active', label: 'সক্রিয়' },
    { value: 'pending', label: 'নিশ্চিতকরণ অপেক্ষমাণ' },
    { value: 'unsubscribed', label: 'বাতিল' },
];

function formatDate(value: string | null): string {
    return value
        ? new Date(value).toLocaleString('bn-BD', { timeZone: 'Asia/Dhaka' })
        : '—';
}

export default function NewsletterIndex({ subscribers, filters }: Props) {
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
            <Head title="নিউজলেটার সাবস্ক্রাইবার" />
            <div className="space-y-6">
                <PageHeader
                    title="নিউজলেটার সাবস্ক্রাইবার"
                    description="সাবস্ক্রিপশনের অবস্থা দেখুন এবং তালিকা CSV হিসেবে রপ্তানি করুন।"
                    actions={
                        <Button asChild variant="outline">
                            <a href={exportUrl}>
                                <Download />
                                CSV রপ্তানি
                            </a>
                        </Button>
                    }
                />

                <form
                    onSubmit={applyFilters}
                    className="flex flex-wrap items-end gap-3"
                >
                    <label className="grid gap-2 text-sm">
                        অবস্থা
                        <select
                            value={status}
                            onChange={(event) => setStatus(event.target.value)}
                            className="h-9 min-w-48 rounded-md border bg-background px-3"
                        >
                            {statuses.map((item) => (
                                <option key={item.value} value={item.value}>
                                    {item.label}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="grid gap-2 text-sm">
                        ইমেইল বা নাম
                        <Input
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            maxLength={100}
                        />
                    </label>
                    <Button type="submit">ফিল্টার</Button>
                </form>

                {subscribers.data.length > 0 ? (
                    <>
                        <div className="overflow-x-auto rounded-md border">
                            <table className="w-full min-w-[760px] text-sm">
                                <thead className="bg-muted/50 text-left">
                                    <tr>
                                        <th className="p-3">ইমেইল</th>
                                        <th className="p-3">নাম</th>
                                        <th className="p-3">অবস্থা</th>
                                        <th className="p-3">সম্মতি</th>
                                        <th className="p-3">নিশ্চিত</th>
                                        <th className="p-3">বাতিল</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {subscribers.data.map((subscriber) => (
                                        <tr
                                            key={subscriber.id}
                                            className="border-t"
                                        >
                                            <td className="p-3">
                                                {subscriber.email}
                                            </td>
                                            <td className="p-3">
                                                {subscriber.name ?? '—'}
                                            </td>
                                            <td className="p-3">
                                                {subscriber.status_label}
                                            </td>
                                            <td className="p-3">
                                                {formatDate(
                                                    subscriber.consented_at,
                                                )}
                                            </td>
                                            <td className="p-3">
                                                {formatDate(
                                                    subscriber.confirmed_at,
                                                )}
                                            </td>
                                            <td className="p-3">
                                                {formatDate(
                                                    subscriber.unsubscribed_at,
                                                )}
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
                        title="কোনো সাবস্ক্রাইবার নেই"
                        description="নির্বাচিত ফিল্টারে কোনো নিউজলেটার সাবস্ক্রাইবার পাওয়া যায়নি।"
                        icon={Mail}
                    />
                )}
            </div>
        </>
    );
}
