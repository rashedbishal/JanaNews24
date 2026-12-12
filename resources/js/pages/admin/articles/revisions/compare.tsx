import { Head, router } from '@inertiajs/react';
import { PageHeader } from '@/components/admin/page-header';
import { SelectField } from '@/components/admin/form-field';
import { Button } from '@/components/ui/button';
import { index as articlesIndex } from '@/routes/admin/articles';
import { compare } from '@/routes/admin/articles/revisions';

type RevisionOption = { id: number; version_number: number };
type Props = {
    article: { id: number; title: string };
    from: RevisionOption;
    to: RevisionOption;
    revisionOptions: RevisionOption[];
    comparison: {
        fields: Record<string, { from: unknown; to: unknown }>;
        snapshots: Record<string, { from: unknown; to: unknown }>;
        body: { type: 'equal' | 'removed' | 'added'; text: string }[];
    };
};

function display(value: unknown): string {
    if (value === null || value === undefined || value === '') {
        return '—';
    }

    return typeof value === 'string' ? value : JSON.stringify(value);
}

export default function CompareRevisions({
    article,
    from,
    to,
    revisionOptions,
    comparison,
}: Props) {
    return (
        <>
            <Head title={`v${from.version_number} ↔ v${to.version_number}`} />
            <div className="mx-auto max-w-6xl space-y-6">
                <PageHeader
                    title="সংস্করণ তুলনা"
                    breadcrumbs={[
                        { title: 'সংবাদ', href: articlesIndex().url },
                        { title: article.title },
                        {
                            title: `v${from.version_number} ↔ v${to.version_number}`,
                        },
                    ]}
                />
                <section className="flex flex-wrap items-end gap-3 rounded-lg border p-4">
                    {(['from', 'to'] as const).map((field) => (
                        <SelectField
                            key={field}
                            id={`compare-${field}`}
                            name={field}
                            label={
                                field === 'from' ? 'আগের সংস্করণ' : 'পরের সংস্করণ'
                            }
                            defaultValue={String(
                                field === 'from' ? from.id : to.id,
                            )}
                            options={revisionOptions.map((item) => ({
                                value: String(item.id),
                                label: `v${item.version_number}`,
                            }))}
                            onChange={(event) => {
                                const nextFrom =
                                    field === 'from'
                                        ? event.currentTarget.value
                                        : String(from.id);
                                const nextTo =
                                    field === 'to'
                                        ? event.currentTarget.value
                                        : String(to.id);
                                if (nextFrom !== nextTo) {
                                    router.get(
                                        compare.url({ article: article.id }),
                                        { from: nextFrom, to: nextTo },
                                        { preserveState: true },
                                    );
                                }
                            }}
                        />
                    ))}
                    <Button
                        variant="outline"
                        onClick={() =>
                            router.get(compare.url({ article: article.id }), {
                                from: from.id,
                                to: to.id,
                            })
                        }
                    >
                        তুলনা হালনাগাদ
                    </Button>
                </section>
                <section className="space-y-3 rounded-lg border p-5">
                    <h2 className="font-semibold">শিরোনাম, সারাংশ ও মেটাডেটা</h2>
                    {Object.entries(comparison.fields).length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            কোনো পরিবর্তন নেই।
                        </p>
                    ) : (
                        Object.entries(comparison.fields).map(
                            ([field, values]) => (
                                <div
                                    key={field}
                                    className="grid gap-2 border-t pt-3 sm:grid-cols-2"
                                >
                                    <div>
                                        <h3 className="text-sm font-semibold">
                                            {field}
                                        </h3>
                                        <p className="text-sm">
                                            {display(values.from)}
                                        </p>
                                    </div>
                                    <p className="text-sm">
                                        {display(values.to)}
                                    </p>
                                </div>
                            ),
                        )
                    )}
                </section>
                <section className="grid gap-4 lg:grid-cols-2">
                    <div className="rounded-lg border p-5">
                        <h2 className="mb-3 font-semibold">আগের লেখা</h2>
                        <p className="leading-8 whitespace-pre-wrap">
                            {comparison.body
                                .filter((segment) => segment.type !== 'added')
                                .map((segment, index) =>
                                    segment.type === 'removed' ? (
                                        <del
                                            key={index}
                                            className="bg-red-100 text-red-900"
                                        >
                                            {segment.text}
                                        </del>
                                    ) : (
                                        <span key={index}>{segment.text}</span>
                                    ),
                                )}
                        </p>
                    </div>
                    <div className="rounded-lg border p-5">
                        <h2 className="mb-3 font-semibold">পরের লেখা</h2>
                        <p className="leading-8 whitespace-pre-wrap">
                            {comparison.body
                                .filter((segment) => segment.type !== 'removed')
                                .map((segment, index) =>
                                    segment.type === 'added' ? (
                                        <ins
                                            key={index}
                                            className="bg-green-100 text-green-900"
                                        >
                                            {segment.text}
                                        </ins>
                                    ) : (
                                        <span key={index}>{segment.text}</span>
                                    ),
                                )}
                        </p>
                    </div>
                </section>
                <section className="space-y-3 rounded-lg border p-5">
                    <h2 className="font-semibold">সম্পর্কিত তথ্য</h2>
                    {Object.entries(comparison.snapshots).map(
                        ([field, values]) => (
                            <div
                                key={field}
                                className="grid gap-3 sm:grid-cols-2"
                            >
                                <div>
                                    <h3 className="font-medium">
                                        {field} · আগের
                                    </h3>
                                    <pre className="overflow-auto text-sm whitespace-pre-wrap">
                                        {display(values.from)}
                                    </pre>
                                </div>
                                <div>
                                    <h3 className="font-medium">
                                        {field} · পরের
                                    </h3>
                                    <pre className="overflow-auto text-sm whitespace-pre-wrap">
                                        {display(values.to)}
                                    </pre>
                                </div>
                            </div>
                        ),
                    )}
                </section>
            </div>
        </>
    );
}
