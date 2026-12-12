import { Link } from '@inertiajs/react';
import { SeoHead } from '@/components/public/seo-head';
import { show as galleryRoute } from '@/routes/public/gallery';
import type { SeoMetadata } from '@/types/public';

type GalleryCard = {
    id: number;
    title: string;
    slug: string;
    description: string | null;
    cover_url: string | null;
    image_count: number;
    published_at: string | null;
};

type Props = {
    seo: SeoMetadata;
    galleries: {
        data: GalleryCard[];
        links: { url: string | null; label: string; active: boolean }[];
        last_page: number;
    };
};

export default function Galleries({ seo, galleries }: Props) {
    return (
        <>
            <SeoHead seo={seo} />
            <main className="mx-auto max-w-7xl space-y-8 px-4 py-8">
                <header className="space-y-2 border-b pb-5">
                    <h1 className="text-3xl font-bold md:text-4xl">
                        ছবির গ্যালারি
                    </h1>
                    <p className="text-muted-foreground">
                        সংবাদ ও ঘটনার নির্বাচিত আলোকচিত্র।
                    </p>
                </header>
                {galleries.data.length === 0 ? (
                    <p className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
                        কোনো প্রকাশিত গ্যালারি নেই।
                    </p>
                ) : (
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {galleries.data.map((gallery) => (
                            <article
                                key={gallery.id}
                                className="overflow-hidden rounded-lg border"
                            >
                                <Link
                                    href={galleryRoute({
                                        id: gallery.id,
                                        slug: gallery.slug,
                                    })}
                                    className="block"
                                >
                                    {gallery.cover_url ? (
                                        <img
                                            src={gallery.cover_url}
                                            alt=""
                                            loading="lazy"
                                            className="aspect-video w-full object-cover"
                                        />
                                    ) : (
                                        <div className="grid aspect-video place-items-center bg-muted text-muted-foreground">
                                            ছবির গ্যালারি
                                        </div>
                                    )}
                                    <div className="space-y-2 p-4">
                                        <h2 className="text-xl font-semibold hover:text-primary">
                                            {gallery.title}
                                        </h2>
                                        {gallery.description && (
                                            <p className="line-clamp-3 text-sm text-muted-foreground">
                                                {gallery.description}
                                            </p>
                                        )}
                                        <p className="text-sm text-muted-foreground">
                                            {gallery.image_count}টি ছবি
                                        </p>
                                    </div>
                                </Link>
                            </article>
                        ))}
                    </div>
                )}
                {galleries.last_page > 1 && (
                    <nav
                        aria-label="গ্যালারি পৃষ্ঠা"
                        className="flex flex-wrap justify-center gap-2"
                    >
                        {galleries.links.map((link, index) =>
                            link.url ? (
                                <Link
                                    key={`${link.label}-${index}`}
                                    href={link.url}
                                    aria-current={
                                        link.active ? 'page' : undefined
                                    }
                                    className={`rounded border px-3 py-2 text-sm ${
                                        link.active
                                            ? 'border-primary bg-primary text-primary-foreground'
                                            : 'hover:bg-muted'
                                    }`}
                                >
                                    {link.label
                                        .replace('Previous', 'আগের')
                                        .replace('Next', 'পরের')
                                        .replaceAll('&laquo;', '')
                                        .replaceAll('&raquo;', '')
                                        .trim()}
                                </Link>
                            ) : null,
                        )}
                    </nav>
                )}
            </main>
        </>
    );
}
