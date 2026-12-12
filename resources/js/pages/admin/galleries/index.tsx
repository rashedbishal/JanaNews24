import { Head, Link } from '@inertiajs/react';
import { EmptyState } from '@/components/admin/empty-state';
import { PageHeader } from '@/components/admin/page-header';
import { Pagination } from '@/components/admin/pagination';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { create, edit } from '@/routes/admin/galleries';
import type { Paginated } from '@/types';

type Gallery = {
    id: number;
    title: string;
    slug: string;
    status: string;
    status_label: string;
    items_count: number;
    cover_url: string | null;
    updated_at: string | null;
};

type Props = {
    galleries: Paginated<Gallery>;
    filters: { search: string };
};

export default function GalleryIndex({ galleries }: Props) {
    return (
        <>
            <Head title="গ্যালারি" />
            <div className="space-y-6">
                <PageHeader
                    title="গ্যালারি"
                    description="ছবির গ্যালারি তৈরি, সাজানো ও প্রকাশ করুন।"
                    breadcrumbs={[{ title: 'মিডিয়া' }, { title: 'গ্যালারি' }]}
                    actions={
                        <Button asChild>
                            <Link href={create()}>নতুন গ্যালারি</Link>
                        </Button>
                    }
                />
                {galleries.data.length === 0 ? (
                    <EmptyState
                        title="কোনো গ্যালারি নেই"
                        description="প্রথম গ্যালারিটি তৈরি করুন।"
                    />
                ) : (
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {galleries.data.map((gallery) => (
                            <Card key={gallery.id} className="overflow-hidden">
                                {gallery.cover_url ? (
                                    <img
                                        src={gallery.cover_url}
                                        alt=""
                                        className="aspect-video w-full object-cover"
                                    />
                                ) : (
                                    <div className="grid aspect-video place-items-center bg-muted text-muted-foreground">
                                        কভার ছবি নেই
                                    </div>
                                )}
                                <CardContent className="space-y-3 p-4">
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <h2 className="font-semibold">
                                                {gallery.title}
                                            </h2>
                                            <p className="text-sm text-muted-foreground">
                                                {gallery.items_count}টি ছবি ·{' '}
                                                {gallery.status_label}
                                            </p>
                                        </div>
                                        <Button
                                            asChild
                                            variant="outline"
                                            size="sm"
                                        >
                                            <Link
                                                href={edit({
                                                    gallery: gallery.id,
                                                })}
                                            >
                                                সম্পাদনা
                                            </Link>
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
                <Pagination {...galleries} />
            </div>
        </>
    );
}
