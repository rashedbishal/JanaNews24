import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, ClipboardList } from 'lucide-react';
import { PageHeader } from '@/components/admin/page-header';
import { Button } from '@/components/ui/button';
import { index as auditLogsIndex } from '@/routes/admin/audit-logs';

type DiffEntry = {
    key: string;
    old: unknown;
    new: unknown;
    old_exists: boolean;
    new_exists: boolean;
};

type Props = {
    log: {
        id: number;
        user: string | null;
        action: string;
        entity_type: string;
        entity_id: number | null;
        ip_address: string | null;
        user_agent: string | null;
        created_at: string | null;
    };
    diff: DiffEntry[];
};

function formatDate(value: string | null): string {
    return value
        ? new Date(value).toLocaleString('bn-BD', { timeZone: 'Asia/Dhaka' })
        : '—';
}

function formatValue(value: unknown, exists: boolean): string {
    if (!exists) {
        return '—';
    }

    return JSON.stringify(value, null, 2) ?? 'null';
}

export default function AuditLogShow({ log, diff }: Props) {
    return (
        <>
            <Head title={`অডিট লগ #${log.id}`} />
            <div className="space-y-6">
                <PageHeader
                    title={`অডিট লগ #${log.id}`}
                    description="এই রেকর্ডটি কেবল দেখার জন্য; এটি সম্পাদনা বা মুছে ফেলা যায় না।"
                    actions={
                        <Button asChild variant="outline">
                            <Link href={auditLogsIndex()}>
                                <ArrowLeft />
                                সব লগ
                            </Link>
                        </Button>
                    }
                />

                <dl className="grid gap-4 rounded-md border p-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                        <dt className="text-muted-foreground">অ্যাকশন</dt>
                        <dd className="font-medium">{log.action}</dd>
                    </div>
                    <div>
                        <dt className="text-muted-foreground">ব্যবহারকারী</dt>
                        <dd className="font-medium">{log.user ?? 'সিস্টেম'}</dd>
                    </div>
                    <div>
                        <dt className="text-muted-foreground">সময়</dt>
                        <dd className="font-medium">
                            {formatDate(log.created_at)}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-muted-foreground">সত্তা</dt>
                        <dd className="font-medium">
                            {log.entity_type}
                            {log.entity_id ? ` #${log.entity_id}` : ''}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-muted-foreground">আইপি ঠিকানা</dt>
                        <dd className="font-medium">{log.ip_address ?? '—'}</dd>
                    </div>
                    <div className="min-w-0">
                        <dt className="text-muted-foreground">ব্রাউজার</dt>
                        <dd className="font-medium break-all">
                            {log.user_agent ?? '—'}
                        </dd>
                    </div>
                </dl>

                {diff.length ? (
                    <div className="overflow-x-auto rounded-md border">
                        <table className="w-full min-w-[700px] text-sm">
                            <thead className="bg-muted/50 text-left">
                                <tr>
                                    <th className="p-3">ক্ষেত্র</th>
                                    <th className="p-3">আগের মান</th>
                                    <th className="p-3">নতুন মান</th>
                                </tr>
                            </thead>
                            <tbody>
                                {diff.map((entry) => (
                                    <tr key={entry.key} className="border-t">
                                        <th className="p-3 text-left align-top font-medium">
                                            {entry.key}
                                        </th>
                                        <td className="max-w-[32rem] p-3 align-top">
                                            <pre className="overflow-x-auto break-words whitespace-pre-wrap">
                                                {formatValue(
                                                    entry.old,
                                                    entry.old_exists,
                                                )}
                                            </pre>
                                        </td>
                                        <td className="max-w-[32rem] p-3 align-top">
                                            <pre className="overflow-x-auto break-words whitespace-pre-wrap">
                                                {formatValue(
                                                    entry.new,
                                                    entry.new_exists,
                                                )}
                                            </pre>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="flex items-center gap-3 rounded-md border p-4 text-sm text-muted-foreground">
                        <ClipboardList className="size-4" />
                        এই লগে পুরোনো বা নতুন কোনো মান নেই।
                    </div>
                )}
            </div>
        </>
    );
}
