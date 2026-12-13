import { Head } from '@inertiajs/react';
import { FileText, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import { DataTable, type DataTableColumn } from '@/components/admin/data-table';
import { EmptyState } from '@/components/admin/empty-state';
import { FilterBar } from '@/components/admin/filter-bar';
import {
    DateTimeField,
    FormField,
    MultiSelectField,
    SelectField,
    SwitchField,
    TextField,
    TextareaField,
} from '@/components/admin/form-field';
import { PageHeader } from '@/components/admin/page-header';
import { Pagination } from '@/components/admin/pagination';
import { PermissionGate } from '@/components/admin/permission-gate';
import { SortableList } from '@/components/admin/sortable-list';
import { StatusBadge } from '@/components/admin/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { _kit, dashboard } from '@/routes/admin';
import { reorder } from '@/routes/admin/_kit';
import type { Paginated } from '@/types';
import { useT } from '@/i18n';

type DemoArticle = {
    id: number;
    title: string;
    section: string;
    status: 'draft' | 'pending_review' | 'published';
};

const demoArticles: DemoArticle[] = [
    {
        id: 1,
        title: 'Newsroom UI kit',
        section: 'Technology',
        status: 'published',
    },
    {
        id: 2,
        title: 'Editorial review',
        section: 'Bangladesh',
        status: 'pending_review',
    },
    { id: 3, title: 'New report', section: 'Sports', status: 'draft' },
];

const articlePaginator: Paginated<DemoArticle> = {
    data: demoArticles,
    current_page: 1,
    last_page: 2,
    per_page: 3,
    total: 6,
    from: 1,
    to: 3,
    links: [
        { url: null, label: '&laquo; Previous', active: false },
        { url: _kit.url({ query: { page: 1 } }), label: '1', active: true },
        { url: _kit.url({ query: { page: 2 } }), label: '2', active: false },
        {
            url: _kit.url({ query: { page: 2 } }),
            label: 'Next &raquo;',
            active: false,
        },
    ],
};

const sortableItems = [
    { id: 'lead', title: 'Lead story' },
    { id: 'latest', title: 'Latest news' },
    { id: 'sports', title: 'Sports' },
];

type SortableDemoItem = (typeof sortableItems)[number];

export default function AdminKitDemo({
    sortableOrder,
}: {
    sortableOrder: string[];
}) {
    const { t } = useT();
    const articleColumns: DataTableColumn<DemoArticle>[] = [
        {
            id: 'title',
            header: t('table.title'),
            sortKey: 'title',
            cell: (article) => (
                <span className="font-medium">{article.title}</span>
            ),
        },
        {
            id: 'section',
            header: t('table.category'),
            cell: (article) => article.section,
        },
        {
            id: 'status',
            header: t('table.status'),
            cell: (article) => (
                <StatusBadge kind="article" status={article.status} />
            ),
        },
    ];
    const filterUrl = _kit.url();
    const orderedDemoItems = sortableOrder
        .map((id) => sortableItems.find((item) => item.id === id))
        .filter((item): item is SortableDemoItem => item !== undefined);

    return (
        <>
            <Head title={t('common.message_0dad17a333')} />
            <div className="space-y-8">
                <PageHeader
                    title={t('common.message_0dad17a333')}
                    description={t('common.message_dc6b3015e7')}
                    breadcrumbs={[
                        {
                            title: t('common.message_08f615a91e'),
                            href: dashboard.url(),
                        },
                        { title: t('common.message_223397eaf8') },
                    ]}
                    actions={
                        <Button
                            onClick={() =>
                                toast.success(t('common.message_9fe106c10e'))
                            }
                        >
                            <Plus />
                            {t('common.message_01c01c9214')}
                        </Button>
                    }
                />

                <section className="space-y-4">
                    <h2 className="text-lg font-semibold">
                        {t('common.message_56e2d33e1f')}
                    </h2>
                    <FilterBar
                        url={filterUrl}
                        initialValues={{ search: '', status: '' }}
                        filters={[
                            {
                                key: 'search',
                                label: t('common.message_249df9ef5c'),
                                type: 'search',
                                placeholder: t('common.message_98c7bca6af'),
                            },
                            {
                                key: 'status',
                                label: t('common.message_506957726f'),
                                type: 'select',
                                options: [
                                    {
                                        value: 'draft',
                                        label: t('common.message_8a03f14e38'),
                                    },
                                    {
                                        value: 'published',
                                        label: t('common.message_9db8b8032f'),
                                    },
                                ],
                            },
                        ]}
                    />
                    <DataTable
                        paginator={articlePaginator}
                        columns={articleColumns}
                        rowKey={(article) => article.id}
                        sort={{
                            url: filterUrl,
                            query: { search: '' },
                            sort: 'title',
                            direction: 'asc',
                        }}
                        rowActions={() => (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                    toast.info(t('common.message_35ea2036c2'))
                                }
                            >
                                {t('common.message_0f40071ab5')}
                            </Button>
                        )}
                    />
                    <Pagination
                        links={articlePaginator.links}
                        from={articlePaginator.from}
                        to={articlePaginator.to}
                        total={articlePaginator.total}
                    />
                </section>

                <section className="space-y-4">
                    <h2 className="text-lg font-semibold">
                        {t('common.message_2efc0efee1')}
                    </h2>
                    <Card>
                        <CardHeader>
                            <CardTitle>
                                {t('common.message_6e4a51e4b8')}
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form
                                className="grid gap-5 md:grid-cols-2"
                                onSubmit={(event) => event.preventDefault()}
                            >
                                <TextField
                                    id="kit-title"
                                    name="title"
                                    label={t('common.message_42319792d8')}
                                    placeholder={t('common.message_98c7bca6af')}
                                    error={t('common.message_15fdb7daa1')}
                                />
                                <SelectField
                                    id="kit-category"
                                    name="category"
                                    label={t('common.message_62333e6205')}
                                    options={[
                                        {
                                            value: 'bangladesh',
                                            label: t(
                                                'common.message_a49ea993dc',
                                            ),
                                        },
                                        {
                                            value: 'sports',
                                            label: t(
                                                'common.message_ee0ef31015',
                                            ),
                                        },
                                    ]}
                                />
                                <TextareaField
                                    id="kit-summary"
                                    name="summary"
                                    label={t('common.message_2948f29945')}
                                    rows={3}
                                    className="md:col-span-2"
                                />
                                <MultiSelectField
                                    id="kit-tags"
                                    name="tags"
                                    label={t('common.message_67d5b186ec')}
                                    options={[
                                        {
                                            value: 'politics',
                                            label: t(
                                                'common.message_c31db7a1a1',
                                            ),
                                        },
                                        {
                                            value: 'economy',
                                            label: t(
                                                'common.message_34c90e82a0',
                                            ),
                                        },
                                        {
                                            value: 'sports',
                                            label: t(
                                                'common.message_ee0ef31015',
                                            ),
                                        },
                                    ]}
                                    defaultValue={['politics']}
                                />
                                <SwitchField
                                    id="kit-featured"
                                    name="featured"
                                    label={t('common.message_bc806ffb0e')}
                                    defaultChecked
                                />
                                <DateTimeField
                                    id="kit-published-at"
                                    name="published_at"
                                    label={t('common.message_c6d5dc354e')}
                                    defaultValue="2026-12-10T08:30:00.000Z"
                                />
                                <FormField
                                    id="kit-extra"
                                    name="extra"
                                    label={t('common.message_33e40196e6')}
                                    hint={t('common.message_2ada6dbe4f')}
                                >
                                    <input
                                        id="kit-extra"
                                        name="extra"
                                        className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                                    />
                                </FormField>
                            </form>
                        </CardContent>
                    </Card>
                </section>

                <section className="grid gap-6 lg:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle>
                                {t('common.message_d8c60b44d4')}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex flex-wrap gap-2">
                                <StatusBadge
                                    kind="article"
                                    status="published"
                                />
                                <StatusBadge
                                    kind="revision"
                                    status="pending_review"
                                />
                                <StatusBadge kind="comment" status="spam" />
                            </div>
                            <PermissionGate
                                perm="articles.publish"
                                fallback={
                                    <p className="text-sm text-muted-foreground">
                                        {t('common.message_1695292663')}
                                    </p>
                                }
                            >
                                <Button>
                                    {t('common.message_a0829014d6')}
                                </Button>
                            </PermissionGate>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>
                                {t('common.message_a1989ad70a')}
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ConfirmDialog
                                trigger={
                                    <Button type="button" variant="destructive">
                                        <Trash2 />
                                        {t('common.message_1520324bee')}
                                    </Button>
                                }
                                title={t('common.message_6189183889')}
                                description={t('common.message_898568b7ce')}
                                confirmLabel={t('common.message_4d2127a650')}
                                onConfirm={() =>
                                    toast.success(
                                        t('common.message_6acc92c4cd'),
                                    )
                                }
                            />
                        </CardContent>
                    </Card>
                </section>

                <section className="grid gap-6 lg:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle>
                                {t('common.message_ed0142ce4a')}
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <SortableList
                                items={orderedDemoItems}
                                postUrl={reorder.url()}
                                renderItem={(item) => (
                                    <span className="font-medium">
                                        {item.title}
                                    </span>
                                )}
                            />
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>
                                {t('common.message_a80b8ee7ee')}
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <EmptyState
                                icon={FileText}
                                title={t('common.message_fd31943285')}
                                description={t('common.message_e1e2dccc1d')}
                                action={
                                    <Button
                                        variant="outline"
                                        onClick={() =>
                                            toast.info(
                                                t('common.message_56a3acbb53'),
                                            )
                                        }
                                    >
                                        {t('common.message_0740cf23cf')}
                                    </Button>
                                }
                            />
                        </CardContent>
                    </Card>
                </section>
            </div>
        </>
    );
}
