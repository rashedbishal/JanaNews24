import { Link } from '@inertiajs/react';
import { AdSlot } from '@/components/public/ad-slot';
import {
    ArticleList,
    type PublicArticlePaginator,
} from '@/components/public/article-list';
import { SeoHead } from '@/components/public/seo-head';
import { show as categoryRoute } from '@/routes/public/categories';
import type { SeoMetadata } from '@/types/public';

type Breadcrumb = {
    label: string;
    href?: string;
};

type Props = {
    seo: SeoMetadata;
    title: string;
    description: string;
    articles: PublicArticlePaginator;
    breadcrumbs: Breadcrumb[];
    chips?: { name: string; slug: string }[];
    profile?: {
        name: string;
        designation: string | null;
        bio: string | null;
        image: string | null;
        image_alt: string | null;
    };
};

export default function PublicListing({
    seo,
    title,
    description,
    articles,
    breadcrumbs,
    chips = [],
    profile,
}: Props) {
    return (
        <>
            <SeoHead seo={seo} />
            <main className="mx-auto max-w-7xl space-y-8 px-4 py-8">
                <nav aria-label="ব্রেডক্রাম্ব">
                    <ol className="flex flex-wrap gap-2 text-sm text-muted-foreground">
                        {breadcrumbs.map((breadcrumb, index) => (
                            <li key={`${breadcrumb.label}-${index}`}>
                                {index > 0 && (
                                    <span aria-hidden="true" className="mr-2">
                                        /
                                    </span>
                                )}
                                {breadcrumb.href ? (
                                    <Link
                                        href={breadcrumb.href}
                                        className="hover:text-foreground hover:underline"
                                    >
                                        {breadcrumb.label}
                                    </Link>
                                ) : (
                                    <span aria-current="page">
                                        {breadcrumb.label}
                                    </span>
                                )}
                            </li>
                        ))}
                    </ol>
                </nav>
                {profile ? (
                    <header className="flex flex-col gap-5 rounded-xl border bg-card p-6 sm:flex-row sm:items-center">
                        {profile.image && (
                            <img
                                src={profile.image}
                                alt={profile.image_alt ?? ''}
                                className="size-28 rounded-full object-cover"
                            />
                        )}
                        <div className="space-y-2">
                            <h1 className="text-3xl font-bold">{title}</h1>
                            {profile.designation && (
                                <p className="font-medium text-primary">
                                    {profile.designation}
                                </p>
                            )}
                            <p className="text-muted-foreground">
                                {profile.bio || description}
                            </p>
                        </div>
                    </header>
                ) : (
                    <header className="space-y-3 border-b pb-5">
                        <h1 className="text-3xl font-bold md:text-4xl">
                            {title}
                        </h1>
                        <p className="max-w-3xl text-muted-foreground">
                            {description}
                        </p>
                    </header>
                )}
                {chips.length > 0 && (
                    <nav aria-label="উপবিভাগ" className="flex flex-wrap gap-2">
                        {chips.map((chip) => (
                            <Link
                                key={chip.slug}
                                href={categoryRoute({ slug: chip.slug })}
                                className="rounded-full border px-4 py-2 text-sm hover:bg-muted"
                            >
                                {chip.name}
                            </Link>
                        ))}
                    </nav>
                )}
                <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_300px]">
                    <ArticleList
                        articles={articles}
                        afterFirstRow={<AdSlot placementKey="category_top" />}
                    />
                    <aside className="space-y-6">
                        <AdSlot placementKey="sidebar_1" />
                        <AdSlot placementKey="sidebar_2" />
                    </aside>
                </div>
            </main>
        </>
    );
}
