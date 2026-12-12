import { Link } from '@inertiajs/react';
import { SeoHead } from '@/components/public/seo-head';
import type { BreakingPageItem, SeoMetadata } from '@/types/public';

type Props = {
    seo: SeoMetadata;
    items: BreakingPageItem[];
};

function formatDhakaDate(value: string | null): string | null {
    return value
        ? new Date(value).toLocaleString('bn-BD', {
              timeZone: 'Asia/Dhaka',
              dateStyle: 'long',
              timeStyle: 'short',
          })
        : null;
}

export default function Breaking({ seo, items }: Props) {
    return (
        <>
            <SeoHead seo={seo} />
            <main className="mx-auto max-w-7xl space-y-6 px-4 py-8">
                <h1 className="text-3xl font-bold">ব্রেকিং নিউজ</h1>
                {items.length === 0 ? (
                    <p className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
                        এই মুহূর্তে কোনো ব্রেকিং নিউজ নেই।
                    </p>
                ) : (
                    <div className="grid gap-5 md:grid-cols-2">
                        {items.map((item) => (
                            <article
                                key={item.id}
                                className="overflow-hidden rounded-lg border bg-card"
                            >
                                <Link href={item.href}>
                                    {item.article.featured_image?.url && (
                                        <img
                                            src={
                                                item.article.featured_image.url
                                            }
                                            alt={
                                                item.article.featured_image
                                                    .alt ?? ''
                                            }
                                            className="aspect-video w-full object-cover"
                                            loading="lazy"
                                        />
                                    )}
                                    <h2 className="p-4 text-xl leading-snug font-bold hover:text-primary">
                                        {item.headline}
                                    </h2>
                                </Link>
                                {item.article.summary && (
                                    <p className="px-4 pb-4 text-sm leading-relaxed text-muted-foreground">
                                        {item.article.summary}
                                    </p>
                                )}
                                {formatDhakaDate(item.article.published_at) && (
                                    <time
                                        dateTime={
                                            item.article.published_at ??
                                            undefined
                                        }
                                        className="block px-4 pb-4 text-xs text-muted-foreground"
                                    >
                                        {formatDhakaDate(
                                            item.article.published_at,
                                        )}
                                    </time>
                                )}
                            </article>
                        ))}
                    </div>
                )}
            </main>
        </>
    );
}
