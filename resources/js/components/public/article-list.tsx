import { PublicPagination } from '@/components/public/pagination';
import { usePublicFormat } from '@/hooks/use-public-format';
import { Link } from '@inertiajs/react';
import { responsiveImageProps } from '@/lib/responsive-image';
import { Fragment, type ReactNode } from 'react';
import { show as articleRoute } from '@/routes/public/articles';
import { show as categoryRoute } from '@/routes/public/categories';
import { show as contributorRoute } from '@/routes/public/contributors';
import type { PublicArticleCard } from '@/types/public';
export type { PublicArticleCard } from '@/types/public';

export type PublicArticlePaginator = {
    data: PublicArticleCard[];
    current_page: number;
    last_page: number;
    links: { url: string | null; label: string; active: boolean }[];
};

type Props = {
    articles: PublicArticlePaginator;
    /** Shown across the grid once the first row of stories has appeared. */
    afterFirstRow?: ReactNode;
};

export function ArticleList({ articles, afterFirstRow }: Props) {
    const { formatDateTime } = usePublicFormat();
    if (articles.data.length === 0) {
        return (
            <p className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
                এই মুহূর্তে কোনো প্রকাশিত সংবাদ নেই।
            </p>
        );
    }

    return (
        <div className="space-y-8">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {articles.data.map((article, index) => (
                    <Fragment key={article.id}>
                        {index === 3 && afterFirstRow && (
                            <div className="col-span-full empty:hidden">
                                {afterFirstRow}
                            </div>
                        )}
                        <article className="border-b pb-4">
                            {article.featured_image?.url && (
                                <Link
                                    href={articleRoute({
                                        id: article.id,
                                        slug: article.slug,
                                    })}
                                >
                                    <img
                                        {...responsiveImageProps(
                                            article.featured_image,
                                            '(min-width: 1280px) 25vw, (min-width: 640px) 33vw, 100vw',
                                        )}
                                        alt={article.featured_image.alt ?? ''}
                                        className="aspect-3/2 w-full rounded-md object-cover"
                                        loading="lazy"
                                    />
                                </Link>
                            )}
                            <div className="space-y-2 pt-3">
                                {article.category &&
                                    (article.category.slug ? (
                                        <Link
                                            href={categoryRoute({
                                                slug: article.category.slug,
                                            })}
                                            className="inline-block py-1 text-sm font-bold text-kicker hover:underline"
                                        >
                                            {article.category.name}
                                        </Link>
                                    ) : (
                                        <span className="text-sm font-bold text-kicker">
                                            {article.category.name}
                                        </span>
                                    ))}
                                {article.is_sponsored && (
                                    <span className="ml-2 rounded bg-muted px-2 py-1 text-xs">
                                        স্পনসরকৃত
                                    </span>
                                )}
                                <h2 className="text-xl leading-snug font-bold">
                                    <Link
                                        href={articleRoute({
                                            id: article.id,
                                            slug: article.slug,
                                        })}
                                        className="hover:text-primary"
                                    >
                                        {article.title}
                                    </Link>
                                </h2>
                                {article.summary && (
                                    <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                                        {article.summary}
                                    </p>
                                )}
                                <div className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                                    {article.author && (
                                        <span>
                                            {article.author.slug ? (
                                                <Link
                                                    href={contributorRoute({
                                                        slug: article.author
                                                            .slug,
                                                    })}
                                                    className="hover:underline"
                                                >
                                                    {article.author.name}
                                                </Link>
                                            ) : (
                                                article.author.name
                                            )}
                                        </span>
                                    )}
                                    {(article.published_at
                                        ? formatDateTime(article.published_at)
                                        : null) && (
                                        <time
                                            dateTime={
                                                article.published_at ??
                                                undefined
                                            }
                                        >
                                            {article.published_at
                                                ? formatDateTime(
                                                      article.published_at,
                                                  )
                                                : null}
                                        </time>
                                    )}
                                </div>
                            </div>
                        </article>
                    </Fragment>
                ))}
            </div>
            {articles.last_page > 1 && (
                <PublicPagination
                    links={articles.links}
                    label="সংবাদ পৃষ্ঠা"
                    showUnavailable
                />
            )}
        </div>
    );
}
