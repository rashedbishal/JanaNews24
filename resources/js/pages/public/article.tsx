import { Minus, Plus } from 'lucide-react';
import { usePublicFormat } from '@/hooks/use-public-format';
import { useEffect, useState } from 'react';
import {
    ArticleBody,
    type ArticleBodyContent,
} from '@/components/public/article-body';
import { ArticleCorrections } from '@/components/public/article-corrections';
import { ArticleComments } from '@/components/public/article-comments';
import { AdSlot } from '@/components/public/ad-slot';
import { ArticleByline } from '@/components/public/article-byline';
import { ArticleBookmarkButton } from '@/components/public/article-bookmark-button';
import { SelfHostedVideo } from '@/components/public/self-hosted-video';
import { RelatedArticles } from '@/components/public/related-articles';
import { SeoHead } from '@/components/public/seo-head';
import { Link } from '@inertiajs/react';
import { show as articleRoute } from '@/routes/public/articles';
import { show as categoryRoute } from '@/routes/public/categories';
import { show as districtRoute } from '@/routes/public/districts';
import { show as divisionRoute } from '@/routes/public/divisions';
import { show as tagRoute } from '@/routes/public/tags';
import { beacon as viewBeacon } from '@/routes/public/analytics';
import type { SeoMetadata } from '@/types/public';
import type { PageProps } from '@/types/ui';
import type { Paginated } from '@/types';
import type { ReaderSummary } from '@/types/public';
import { usePage } from '@inertiajs/react';
import {
    LightboxScope,
    lightboxImageProps,
} from '@/components/public/image-lightbox';
import { responsiveImageProps } from '@/lib/responsive-image';

type Breadcrumb = {
    label: string;
    href?: string;
};

type Props = {
    seo: SeoMetadata;
    article: {
        id: number;
        is_bookmarked: boolean;
        title: string;
        slug: string;
        subtitle: string | null;
        summary: string | null;
        body: ArticleBodyContent;
        is_sponsored: boolean;
        sponsor_name: string | null;
        published_at: string | null;
        content_updated_at: string | null;
        category: { name: string; slug: string | null } | null;
        breadcrumbs: Breadcrumb[];
        authors: { name: string; slug: string | null }[];
        featured_image: {
            url: string;
            alt: string | null;
            srcset?: string | null;
            width?: number | null;
            height?: number | null;
            caption: string | null;
            credit: string | null;
        } | null;
        tags: { name: string; slug: string }[];
        locations: {
            division: { name: string; slug: string };
            district: { name: string; slug: string } | null;
            upazila: { name: string; slug: string } | null;
        }[];
        corrections: {
            id: number;
            correction_note: string;
            previous_text: string | null;
            corrected_text: string | null;
            created_at: string;
        }[];
    };
    comments: Paginated<{
        id: number;
        name: string;
        body: string;
        created_at: string | null;
        replies: {
            id: number;
            name: string;
            body: string;
            created_at: string | null;
        }[];
    }>;
    comments_enabled: boolean;
    related_articles: {
        id: number;
        title: string;
        slug: string;
        summary: string | null;
        published_at: string | null;
        is_sponsored: boolean;
        category: { name: string; slug: string | null } | null;
        author: { name: string; slug: string | null } | null;
        featured_image: { url: string | null; alt: string | null } | null;
    }[];
    video_embeds: Record<
        string,
        { title: string; poster_url: string | null; credit: string | null }
    >;
    video_files: {
        id: number;
        url: string;
        mime_type: string;
        title: string;
        caption: string | null;
        credit: string | null;
        poster_url: string | null;
    }[];
};

function ShareLinks({ title, url }: { title: string; url: string }) {
    const [copyMessage, setCopyMessage] = useState('');
    const encodedUrl = encodeURIComponent(url);
    const encodedTitle = encodeURIComponent(title);

    function copyLink() {
        if (!navigator.clipboard) {
            setCopyMessage('এই ব্রাউজারে লিংক কপি সমর্থিত নয়');

            return;
        }

        void navigator.clipboard
            .writeText(url)
            .then(() => setCopyMessage('লিংক কপি হয়েছে'))
            .catch(() => setCopyMessage('লিংক কপি করা যায়নি'));
    }

    return (
        <nav
            aria-label="সংবাদ শেয়ার করুন"
            className="flex flex-wrap items-center gap-2"
        >
            <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center rounded-lg border bg-card px-3 text-sm hover:bg-muted"
            >
                Facebook
            </a>
            <a
                href={`https://api.whatsapp.com/send?text=${encodedTitle}%20${encodedUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center rounded-lg border bg-card px-3 text-sm hover:bg-muted"
            >
                WhatsApp
            </a>
            <a
                href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center rounded-lg border bg-card px-3 text-sm hover:bg-muted"
            >
                X
            </a>
            <button
                type="button"
                onClick={copyLink}
                className="inline-flex min-h-11 items-center rounded-lg border bg-card px-3 text-sm hover:bg-muted"
            >
                লিংক কপি
            </button>
            {copyMessage && (
                <span role="status" className="text-sm text-muted-foreground">
                    {copyMessage}
                </span>
            )}
        </nav>
    );
}

export default function PublicArticle({
    article,
    related_articles,
    video_embeds,
    video_files,
    seo,
    comments,
    comments_enabled,
}: Props) {
    const { formatDateTime } = usePublicFormat();
    const [textSize, setTextSize] = useState(18);
    const publishedDate = article.published_at
        ? formatDateTime(article.published_at)
        : null;
    const updatedDate = article.content_updated_at
        ? formatDateTime(article.content_updated_at)
        : null;
    const { reader } = usePage<PageProps & { reader: ReaderSummary | null }>()
        .props;

    useEffect(() => {
        if (typeof navigator.sendBeacon !== 'function') {
            return;
        }

        navigator.sendBeacon(
            viewBeacon(article.id).url,
            new Blob([], { type: 'application/json' }),
        );
    }, [article.id]);

    return (
        <>
            <SeoHead seo={seo} />
            <main className="mx-auto max-w-6xl px-4 py-8">
                <div
                    className={
                        related_articles.length > 0
                            ? 'grid items-start gap-12 lg:grid-cols-[minmax(0,45rem)_minmax(0,1fr)]'
                            : 'mx-auto max-w-180'
                    }
                >
                    <div className="min-w-0 space-y-8">
                        <nav aria-label="ব্রেডক্রাম্ব">
                            <ol className="flex flex-wrap gap-2 text-sm text-muted-foreground">
                                {(article.breadcrumbs.length > 1
                                    ? article.breadcrumbs.filter(
                                          (crumb) => crumb.href,
                                      )
                                    : article.breadcrumbs
                                ).map((breadcrumb, index) => (
                                    <li key={`${breadcrumb.label}-${index}`}>
                                        {index > 0 && (
                                            <span
                                                aria-hidden="true"
                                                className="mr-2"
                                            >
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
                        <LightboxScope className="space-y-5">
                            <article className="space-y-5">
                                <header className="space-y-3">
                                    {article.category &&
                                        (article.category.slug ? (
                                            <Link
                                                href={categoryRoute({
                                                    slug: article.category.slug,
                                                })}
                                                className="font-bold text-kicker hover:underline"
                                            >
                                                {article.category.name}
                                            </Link>
                                        ) : (
                                            <span className="font-bold text-kicker">
                                                {article.category.name}
                                            </span>
                                        ))}
                                    <h1 className="text-3xl leading-snug font-extrabold md:text-[2.5rem] md:leading-[1.35]">
                                        {article.title}
                                    </h1>
                                    {article.subtitle && (
                                        <p className="text-xl text-muted-foreground">
                                            {article.subtitle}
                                        </p>
                                    )}
                                </header>
                                <div className="space-y-3 border-y py-3">
                                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm text-muted-foreground">
                                        <ArticleByline
                                            authors={article.authors}
                                        />
                                        {publishedDate && (
                                            <time
                                                dateTime={
                                                    article.published_at ??
                                                    undefined
                                                }
                                            >
                                                {publishedDate}
                                            </time>
                                        )}
                                        {updatedDate && (
                                            <span>হালনাগাদ: {updatedDate}</span>
                                        )}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <button
                                            type="button"
                                            aria-label="লেখা ছোট করুন"
                                            title="লেখা ছোট করুন"
                                            disabled={textSize <= 16}
                                            onClick={() =>
                                                setTextSize(textSize - 2)
                                            }
                                            className="size-11 rounded-lg border bg-card hover:bg-muted disabled:opacity-50"
                                        >
                                            <Minus
                                                aria-hidden="true"
                                                className="mx-auto size-5"
                                            />
                                        </button>
                                        <button
                                            type="button"
                                            aria-label="লেখা বড় করুন"
                                            title="লেখা বড় করুন"
                                            disabled={textSize >= 26}
                                            onClick={() =>
                                                setTextSize(textSize + 2)
                                            }
                                            className="size-11 rounded-lg border bg-card hover:bg-muted disabled:opacity-50"
                                        >
                                            <Plus
                                                aria-hidden="true"
                                                className="mx-auto size-5"
                                            />
                                        </button>
                                        <ArticleBookmarkButton
                                            articleId={article.id}
                                            isBookmarked={article.is_bookmarked}
                                            reader={reader ?? null}
                                        />
                                        <ShareLinks
                                            title={article.title}
                                            url={seo.canonical}
                                        />
                                    </div>
                                </div>
                                <AdSlot placementKey="article_top" />
                                {article.is_sponsored && (
                                    <p className="rounded-lg bg-muted px-4 py-2 text-sm">
                                        স্পনসরকৃত সংবাদ
                                        {article.sponsor_name
                                            ? ` · ${article.sponsor_name}`
                                            : ''}
                                    </p>
                                )}
                                {article.summary && (
                                    <section
                                        aria-labelledby="summary-heading"
                                        className="rounded-xl bg-muted px-5 py-4"
                                    >
                                        <h2
                                            id="summary-heading"
                                            className="mb-1 text-lg font-bold"
                                        >
                                            এক নজরে
                                        </h2>
                                        <p className="text-lg leading-relaxed">
                                            {article.summary}
                                        </p>
                                    </section>
                                )}
                                {article.featured_image && (
                                    <figure>
                                        <img
                                            {...responsiveImageProps(
                                                article.featured_image,
                                                '(min-width: 1280px) 760px, (min-width: 1024px) 66vw, 100vw',
                                            )}
                                            alt={
                                                article.featured_image.alt ?? ''
                                            }
                                            {...lightboxImageProps}
                                            className="h-auto w-full cursor-zoom-in rounded-md"
                                            loading="eager"
                                            fetchPriority="high"
                                        />
                                        {(article.featured_image.caption ||
                                            article.featured_image.credit) && (
                                            <figcaption className="mt-2 text-sm text-muted-foreground">
                                                {article.featured_image.caption}
                                                {article.featured_image
                                                    .caption &&
                                                article.featured_image.credit
                                                    ? ' · '
                                                    : ''}
                                                {article.featured_image.credit}
                                            </figcaption>
                                        )}
                                    </figure>
                                )}
                                <div
                                    className="space-y-5"
                                    style={{ fontSize: textSize }}
                                >
                                    <ArticleBody
                                        content={article.body}
                                        videoEmbeds={video_embeds}
                                        getArticleHref={(id) =>
                                            articleRoute.url({ id, slug: '' })
                                        }
                                    />
                                </div>
                                {video_files.map((video) => (
                                    <SelfHostedVideo
                                        key={video.id}
                                        src={video.url}
                                        mimeType={video.mime_type}
                                        title={video.title}
                                        caption={video.caption}
                                        credit={video.credit}
                                        posterUrl={video.poster_url}
                                    />
                                ))}
                            </article>
                        </LightboxScope>
                        <ArticleCorrections corrections={article.corrections} />
                        <AdSlot placementKey="article_inline_1" />
                        {article.tags.length > 0 && (
                            <nav
                                aria-label="সংবাদের ট্যাগ"
                                className="flex flex-wrap gap-2"
                            >
                                {article.tags.map((tag) => (
                                    <Link
                                        key={tag.slug}
                                        href={tagRoute({ slug: tag.slug })}
                                        className="rounded-full bg-muted px-3.5 py-1 text-sm hover:text-primary"
                                    >
                                        #{tag.name}
                                    </Link>
                                ))}
                            </nav>
                        )}
                        {article.locations.length > 0 && (
                            <nav
                                aria-label="সংবাদের স্থান"
                                className="flex flex-wrap gap-3 text-sm"
                            >
                                {article.locations.map((location, index) => (
                                    <span
                                        key={`${location.division.slug}-${location.district?.slug ?? index}`}
                                        className="flex flex-wrap gap-2"
                                    >
                                        <Link
                                            href={divisionRoute({
                                                slug: location.division.slug,
                                            })}
                                            className="hover:underline"
                                        >
                                            {location.division.name}
                                        </Link>
                                        {location.district && (
                                            <Link
                                                href={districtRoute({
                                                    slug: location.district
                                                        .slug,
                                                })}
                                                className="hover:underline"
                                            >
                                                {location.district.name}
                                            </Link>
                                        )}
                                        {location.upazila && (
                                            <span>{location.upazila.name}</span>
                                        )}
                                    </span>
                                ))}
                            </nav>
                        )}
                        <ArticleComments
                            articleId={article.id}
                            comments={comments}
                            enabled={comments_enabled}
                            reader={reader ?? null}
                        />
                        <AdSlot placementKey="article_inline_2" />
                        <AdSlot placementKey="article_bottom" />
                    </div>
                    <RelatedArticles articles={related_articles} />
                </div>
            </main>
        </>
    );
}
