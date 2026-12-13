import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { PageHeader } from '@/components/admin/page-header';
import { SelectField } from '@/components/admin/form-field';
import { Button } from '@/components/ui/button';
import { index as articlesIndex } from '@/routes/admin/articles';
import { compare, show } from '@/routes/admin/articles/revisions';
import { useT } from '@/i18n';

type Revision = {
    id: number;
    version_number: number;
    status: string;
    change_type: string;
    title: string;
    editor_name: string | null;
    classified_by_name: string | null;
    created_at: string | null;
    submitted_at: string | null;
    approved_at: string | null;
    published_at: string | null;
    url: string;
};

type Props = {
    article: { id: number; title: string };
    revisions: { data: Revision[] };
    revisionOptions: { id: number; version_number: number }[];
    workflows: {
        action: string;
        from_status: string;
        to_status: string;
        remarks: string | null;
        actor_name: string | null;
        created_at: string | null;
        revision_id: number | null;
    }[];
};

export default function ArticleRevisions({
    article,
    revisions,
    revisionOptions,
    workflows,
}: Props) {
    const { t } = useT();
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');

    return (
        <>
            <Head
                title={t('articles.message_2d4c41e39b', { p0: article.title })}
            />
            <div className="mx-auto max-w-6xl space-y-6">
                <PageHeader
                    title={t('articles.message_2eb342579e')}
                    breadcrumbs={[
                        {
                            title: t('articles.message_37452fe790'),
                            href: articlesIndex().url,
                        },
                        { title: article.title },
                        { title: t('articles.message_2eb342579e') },
                    ]}
                />
                <section className="space-y-4 rounded-lg border p-5">
                    <h2 className="font-semibold">
                        {t('articles.message_917b4b2f97')}
                    </h2>
                    <div className="grid gap-4 sm:grid-cols-3">
                        <SelectField
                            id="revision-from"
                            name="from"
                            label={t('articles.message_dd67dd6780')}
                            value={from}
                            onChange={(event) =>
                                setFrom(event.currentTarget.value)
                            }
                            options={revisionOptions.map((item) => ({
                                value: String(item.id),
                                label: `v${item.version_number}`,
                            }))}
                        />
                        <SelectField
                            id="revision-to"
                            name="to"
                            label={t('articles.message_b5e0fc471b')}
                            value={to}
                            onChange={(event) =>
                                setTo(event.currentTarget.value)
                            }
                            options={revisionOptions.map((item) => ({
                                value: String(item.id),
                                label: `v${item.version_number}`,
                            }))}
                        />
                        <div className="flex items-end">
                            <Button
                                disabled={!from || !to || from === to}
                                onClick={() =>
                                    router.get(
                                        compare.url({ article: article.id }),
                                        { from, to },
                                    )
                                }
                            >
                                {t('articles.message_e8d98e8ccc')}
                            </Button>
                        </div>
                    </div>
                </section>
                <section className="overflow-hidden rounded-lg border">
                    <h2 className="border-b p-4 font-semibold">
                        {t('articles.message_441bc5028d')}
                    </h2>
                    <div className="divide-y">
                        {revisions.data.map((revision) => (
                            <Link
                                key={revision.id}
                                href={
                                    show({
                                        article: article.id,
                                        revision: revision.id,
                                    }).url
                                }
                                className="grid gap-2 p-4 hover:bg-muted/50 sm:grid-cols-[5rem_1fr_12rem]"
                            >
                                <span className="font-semibold">
                                    v{revision.version_number}
                                </span>
                                <span>
                                    <span className="block font-medium">
                                        {revision.title}
                                    </span>
                                    <span className="text-sm text-muted-foreground">
                                        {revision.change_type} ·{' '}
                                        {revision.editor_name ??
                                            t('articles.message_4be8fdc1c9')}
                                    </span>
                                </span>
                                <span className="text-sm text-muted-foreground">
                                    {revision.status}
                                </span>
                            </Link>
                        ))}
                    </div>
                </section>
                <section className="space-y-3 rounded-lg border p-5">
                    <h2 className="font-semibold">
                        {t('articles.message_bd05cf7af9')}
                    </h2>
                    {workflows.map((workflow, index) => (
                        <article
                            key={`${workflow.action}-${index}`}
                            className="border-l-2 pl-4"
                        >
                            <p className="font-medium">
                                {workflow.action} ·{' '}
                                {workflow.actor_name ??
                                    t('articles.message_859c1b5087')}
                            </p>
                            <p className="text-sm text-muted-foreground">
                                {workflow.from_status} → {workflow.to_status}
                                {workflow.revision_id
                                    ? ` · v${revisionOptions.find((item) => item.id === workflow.revision_id)?.version_number ?? ''}`
                                    : ''}
                            </p>
                            {workflow.remarks && (
                                <p className="mt-1 text-sm">
                                    {workflow.remarks}
                                </p>
                            )}
                        </article>
                    ))}
                </section>
            </div>
        </>
    );
}
