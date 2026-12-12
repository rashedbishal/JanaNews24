import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { PageHeader } from '@/components/admin/page-header';
import { SelectField } from '@/components/admin/form-field';
import { Button } from '@/components/ui/button';
import { index as articlesIndex } from '@/routes/admin/articles';
import { compare, show } from '@/routes/admin/articles/revisions';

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
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');

    return (
        <>
            <Head title={`সংস্করণ ইতিহাস · ${article.title}`} />
            <div className="mx-auto max-w-6xl space-y-6">
                <PageHeader
                    title="সংস্করণ ইতিহাস"
                    breadcrumbs={[
                        { title: 'সংবাদ', href: articlesIndex().url },
                        { title: article.title },
                        { title: 'সংস্করণ ইতিহাস' },
                    ]}
                />
                <section className="space-y-4 rounded-lg border p-5">
                    <h2 className="font-semibold">সংস্করণ তুলনা</h2>
                    <div className="grid gap-4 sm:grid-cols-3">
                        <SelectField
                            id="revision-from"
                            name="from"
                            label="আগের সংস্করণ"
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
                            label="পরের সংস্করণ"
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
                                তুলনা দেখুন
                            </Button>
                        </div>
                    </div>
                </section>
                <section className="overflow-hidden rounded-lg border">
                    <h2 className="border-b p-4 font-semibold">সংস্করণসমূহ</h2>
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
                                        {revision.editor_name ?? 'অজানা সম্পাদক'}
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
                    <h2 className="font-semibold">সম্পাদনা ও পর্যালোচনা টাইমলাইন</h2>
                    {workflows.map((workflow, index) => (
                        <article
                            key={`${workflow.action}-${index}`}
                            className="border-l-2 pl-4"
                        >
                            <p className="font-medium">
                                {workflow.action} ·{' '}
                                {workflow.actor_name ?? 'সিস্টেম'}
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
