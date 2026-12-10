import { Form, Head, router } from '@inertiajs/react';
import { useMemo } from 'react';
import { DataTable, type DataTableColumn } from '@/components/admin/data-table';
import {
    FilterBar,
    type FilterDefinition,
} from '@/components/admin/filter-bar';
import { PageHeader } from '@/components/admin/page-header';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import TagController from '@/actions/App/Domains/Taxonomy/Http/Controllers/Admin/TagController';
import { destroy, index, store } from '@/routes/admin/tags';
import type { Paginated } from '@/types';

type Tag = {
    id: number;
    name: string;
    slug: string;
    articles_count: number;
};

type Props = {
    tags: Paginated<Tag>;
    filters: { search: string };
};

export default function TagsIndex({ tags, filters }: Props) {
    const filterDefinitions = useMemo<FilterDefinition[]>(
        () => [
            {
                key: 'search',
                label: 'ট্যাগ খুঁজুন',
                type: 'search',
                placeholder: 'নাম বা স্লাগ',
            },
        ],
        [],
    );
    const columns = useMemo<DataTableColumn<Tag>[]>(
        () => [
            {
                id: 'tag',
                header: 'ট্যাগ সম্পাদনা',
                cell: (tag) => (
                    <Form
                        {...TagController.update.form({ tag: tag.id })}
                        options={{ preserveScroll: true }}
                        className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]"
                    >
                        {({ processing, errors }) => (
                            <>
                                <div className="grid gap-1">
                                    <Label
                                        htmlFor={`tag-name-${tag.id}`}
                                        className="sr-only"
                                    >
                                        নাম
                                    </Label>
                                    <Input
                                        id={`tag-name-${tag.id}`}
                                        name="name"
                                        defaultValue={tag.name}
                                        aria-label="ট্যাগের নাম"
                                        maxLength={100}
                                    />
                                    <InputError message={errors.name} />
                                </div>
                                <div className="grid gap-1">
                                    <Label
                                        htmlFor={`tag-slug-${tag.id}`}
                                        className="sr-only"
                                    >
                                        স্লাগ
                                    </Label>
                                    <Input
                                        id={`tag-slug-${tag.id}`}
                                        name="slug"
                                        defaultValue={tag.slug}
                                        aria-label="ট্যাগের স্লাগ"
                                        maxLength={191}
                                    />
                                    <InputError message={errors.slug} />
                                </div>
                                <Button
                                    type="submit"
                                    variant="outline"
                                    disabled={processing}
                                >
                                    সংরক্ষণ
                                </Button>
                            </>
                        )}
                    </Form>
                ),
            },
            {
                id: 'articles',
                header: 'সংবাদ',
                cell: (tag) => tag.articles_count,
            },
        ],
        [],
    );

    return (
        <>
            <Head title="ট্যাগ ব্যবস্থাপনা" />
            <div className="space-y-6">
                <PageHeader
                    title="ট্যাগ ব্যবস্থাপনা"
                    description="ট্যাগ তৈরি, সম্পাদনা ও মুছে ফেলুন।"
                />

                <Form
                    {...store.form()}
                    options={{ preserveScroll: true }}
                    className="grid gap-4 rounded-lg border p-4 md:grid-cols-[1fr_1fr_auto]"
                >
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor="new-tag-name">নতুন ট্যাগ</Label>
                                <Input
                                    id="new-tag-name"
                                    name="name"
                                    required
                                    maxLength={100}
                                    placeholder="ট্যাগের নাম"
                                />
                                <InputError message={errors.name} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="new-tag-slug">স্লাগ</Label>
                                <Input
                                    id="new-tag-slug"
                                    name="slug"
                                    required
                                    maxLength={191}
                                    placeholder="latin-slug"
                                />
                                <InputError message={errors.slug} />
                            </div>
                            <div className="flex items-end">
                                <Button type="submit" disabled={processing}>
                                    {processing ? 'তৈরি হচ্ছে…' : 'ট্যাগ তৈরি'}
                                </Button>
                            </div>
                        </>
                    )}
                </Form>

                <FilterBar
                    url={index.url()}
                    filters={filterDefinitions}
                    initialValues={filters}
                />

                <DataTable
                    paginator={tags}
                    columns={columns}
                    rowKey={(tag) => tag.id}
                    rowActions={(tag) => (
                        <ConfirmDialog
                            trigger={
                                <Button variant="destructive" size="sm">
                                    মুছুন
                                </Button>
                            }
                            title="ট্যাগ মুছে ফেলবেন?"
                            description="ট্যাগটি মুছলে সংবাদ থেকে এর সংযোগও সরবে।"
                            confirmLabel="ট্যাগ মুছুন"
                            onConfirm={() =>
                                router.delete(destroy.url({ tag: tag.id }), {
                                    preserveScroll: true,
                                })
                            }
                        />
                    )}
                />
            </div>
        </>
    );
}
