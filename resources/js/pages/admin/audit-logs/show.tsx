import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, ClipboardList } from 'lucide-react';
import { PageHeader } from '@/components/admin/page-header';
import { Button } from '@/components/ui/button';
import { index as auditLogsIndex } from '@/routes/admin/audit-logs';
import { useT } from '@/i18n';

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

function formatValue(value: unknown, exists: boolean): string {
    if (!exists) {
        return '—';
    }

    return JSON.stringify(value, null, 2) ?? 'null';
}

export default function AuditLogShow({ log, diff }: Props) {
    const { t, formatDateTime } = useT();
    return (
        <>
            <Head title={t('audit.message_119b6197e7', { p0: log.id })} />
            <div className="space-y-6">
                <PageHeader
                    title={t('audit.message_119b6197e7', { p0: log.id })}
                    description={t('audit.message_e4c86ff0d8')}
                    actions={
                        <Button asChild variant="outline">
                            <Link href={auditLogsIndex()}>
                                <ArrowLeft />
                                {t('audit.message_5e80f198e3')}
                            </Link>
                        </Button>
                    }
                />

                <dl className="grid gap-4 rounded-md border p-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                        <dt className="text-muted-foreground">
                            {t('audit.message_b57258050d')}
                        </dt>
                        <dd className="font-medium">{log.action}</dd>
                    </div>
                    <div>
                        <dt className="text-muted-foreground">
                            {t('audit.message_142b4b1c02')}
                        </dt>
                        <dd className="font-medium">
                            {log.user ?? t('audit.message_6afbd4d3af')}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-muted-foreground">
                            {t('audit.message_74bc553921')}
                        </dt>
                        <dd className="font-medium">
                            {log.created_at
                                ? formatDateTime(log.created_at)
                                : '—'}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-muted-foreground">
                            {t('audit.message_5ef5155835')}
                        </dt>
                        <dd className="font-medium">
                            {log.entity_type}
                            {log.entity_id ? ` #${log.entity_id}` : ''}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-muted-foreground">
                            {t('audit.message_830ae0fe67')}
                        </dt>
                        <dd className="font-medium">{log.ip_address ?? '—'}</dd>
                    </div>
                    <div className="min-w-0">
                        <dt className="text-muted-foreground">
                            {t('audit.message_2bc5b643de')}
                        </dt>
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
                                    <th className="p-3">
                                        {t('audit.message_4d48eac25b')}
                                    </th>
                                    <th className="p-3">
                                        {t('audit.message_bbe8684df8')}
                                    </th>
                                    <th className="p-3">
                                        {t('audit.message_ae1c50feea')}
                                    </th>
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
                        {t('audit.message_c1d8f9d833')}
                    </div>
                )}
            </div>
        </>
    );
}
