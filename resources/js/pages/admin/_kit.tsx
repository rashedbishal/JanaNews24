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

type DemoArticle = {
    id: number;
    title: string;
    section: string;
    status: 'draft' | 'pending_review' | 'published';
};

const demoArticles: DemoArticle[] = [
    { id: 1, title: 'নিউজরুম UI কিট', section: 'প্রযুক্তি', status: 'published' },
    {
        id: 2,
        title: 'সম্পাদনা পর্যালোচনা',
        section: 'বাংলাদেশ',
        status: 'pending_review',
    },
    { id: 3, title: 'নতুন প্রতিবেদন', section: 'খেলাধুলা', status: 'draft' },
];

const articleColumns: DataTableColumn<DemoArticle>[] = [
    {
        id: 'title',
        header: 'শিরোনাম',
        sortKey: 'title',
        cell: (article) => <span className="font-medium">{article.title}</span>,
    },
    {
        id: 'section',
        header: 'বিভাগ',
        cell: (article) => article.section,
    },
    {
        id: 'status',
        header: 'অবস্থা',
        cell: (article) => (
            <StatusBadge kind="article" status={article.status} />
        ),
    },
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
    { id: 'lead', title: 'প্রধান সংবাদ' },
    { id: 'latest', title: 'সর্বশেষ সংবাদ' },
    { id: 'sports', title: 'খেলাধুলা' },
];

type SortableDemoItem = (typeof sortableItems)[number];

export default function AdminKitDemo({
    sortableOrder,
}: {
    sortableOrder: string[];
}) {
    const filterUrl = _kit.url();
    const orderedDemoItems = sortableOrder
        .map((id) => sortableItems.find((item) => item.id === id))
        .filter((item): item is SortableDemoItem => item !== undefined);

    return (
        <>
            <Head title="অ্যাডমিন UI কিট" />
            <div className="space-y-8">
                <PageHeader
                    title="অ্যাডমিন UI কিট"
                    description="নিউজরুম CMS-এর পুনর্ব্যবহারযোগ্য উপাদানের স্থানীয় ডেমো।"
                    breadcrumbs={[
                        { title: 'ড্যাশবোর্ড', href: dashboard.url() },
                        { title: 'UI কিট' },
                    ]}
                    actions={
                        <Button
                            onClick={() => toast.success('নতুন আইটেমের ডেমো')}
                        >
                            <Plus />
                            নতুন আইটেম
                        </Button>
                    }
                />

                <section className="space-y-4">
                    <h2 className="text-lg font-semibold">ফিল্টার ও টেবিল</h2>
                    <FilterBar
                        url={filterUrl}
                        initialValues={{ search: '', status: '' }}
                        filters={[
                            {
                                key: 'search',
                                label: 'খুঁজুন',
                                type: 'search',
                                placeholder: 'শিরোনাম লিখুন',
                            },
                            {
                                key: 'status',
                                label: 'অবস্থা',
                                type: 'select',
                                options: [
                                    { value: 'draft', label: 'খসড়া' },
                                    { value: 'published', label: 'প্রকাশিত' },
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
                                onClick={() => toast.info('ডেমো সম্পাদনা')}
                            >
                                সম্পাদনা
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
                    <h2 className="text-lg font-semibold">ফর্ম ফিল্ড</h2>
                    <Card>
                        <CardHeader>
                            <CardTitle>সংবাদ ফর্মের উদাহরণ</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form
                                className="grid gap-5 md:grid-cols-2"
                                onSubmit={(event) => event.preventDefault()}
                            >
                                <TextField
                                    id="kit-title"
                                    name="title"
                                    label="শিরোনাম"
                                    placeholder="শিরোনাম লিখুন"
                                    error="এই ক্ষেত্রটি একটি উদাহরণ ত্রুটি।"
                                />
                                <SelectField
                                    id="kit-category"
                                    name="category"
                                    label="বিভাগ"
                                    options={[
                                        {
                                            value: 'bangladesh',
                                            label: 'বাংলাদেশ',
                                        },
                                        { value: 'sports', label: 'খেলাধুলা' },
                                    ]}
                                />
                                <TextareaField
                                    id="kit-summary"
                                    name="summary"
                                    label="সারসংক্ষেপ"
                                    rows={3}
                                    className="md:col-span-2"
                                />
                                <MultiSelectField
                                    id="kit-tags"
                                    name="tags"
                                    label="ট্যাগ"
                                    options={[
                                        { value: 'politics', label: 'রাজনীতি' },
                                        { value: 'economy', label: 'অর্থনীতি' },
                                        { value: 'sports', label: 'খেলাধুলা' },
                                    ]}
                                    defaultValue={['politics']}
                                />
                                <SwitchField
                                    id="kit-featured"
                                    name="featured"
                                    label="প্রচ্ছদে দেখান"
                                    defaultChecked
                                />
                                <DateTimeField
                                    id="kit-published-at"
                                    name="published_at"
                                    label="প্রকাশের সময়"
                                    defaultValue="2026-12-10T08:30:00.000Z"
                                />
                                <FormField
                                    id="kit-extra"
                                    name="extra"
                                    label="কাস্টম কন্ট্রোল"
                                    hint="FormField wrapper-এ যেকোনো কন্ট্রোল বসানো যায়।"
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
                            <CardTitle>অবস্থা ও অনুমতি</CardTitle>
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
                                        articles.publish অনুমতি নেই।
                                    </p>
                                }
                            >
                                <Button>প্রকাশ করুন</Button>
                            </PermissionGate>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>নিশ্চিতকরণ ডায়ালগ</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ConfirmDialog
                                trigger={
                                    <Button type="button" variant="destructive">
                                        <Trash2 />
                                        ডেমো মুছুন
                                    </Button>
                                }
                                title="ডেমো আইটেম মুছবেন?"
                                description="এই ডেমো ক্রিয়াটি শুধু একটি নিশ্চিতকরণ বার্তা দেখায়।"
                                confirmLabel="হ্যাঁ, মুছুন"
                                onConfirm={() =>
                                    toast.success('ডেমো নিশ্চিতকরণ সম্পন্ন')
                                }
                            />
                        </CardContent>
                    </Card>
                </section>

                <section className="grid gap-6 lg:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle>ড্র্যাগ করে সাজান</CardTitle>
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
                            <CardTitle>খালি অবস্থা</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <EmptyState
                                icon={FileText}
                                title="কোনো প্রতিবেদন নেই"
                                description="নতুন প্রতিবেদন তৈরি করলে তা এখানে দেখা যাবে।"
                                action={
                                    <Button
                                        variant="outline"
                                        onClick={() =>
                                            toast.info('খালি অবস্থার ডেমো')
                                        }
                                    >
                                        নতুন প্রতিবেদন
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
