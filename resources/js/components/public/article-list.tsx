import { Link } from '@inertiajs/react';
import { show as articleRoute } from '@/routes/public/articles';
import { show as categoryRoute } from '@/routes/public/categories';
import { show as contributorRoute } from '@/routes/public/contributors';

export type PublicArticleCard = {
    id: number;
    title: string;
    slug: string;
    summary: string | null;
    published_at: string | null;
    is_sponsored: boolean;
    category: { name: string; slug: string | null } | null;
    author: { name: string; slug: string | null } | null;
    featured_image: { url: string | null; alt: string | null } | null;
};

export type PublicArticlePaginator = {
    data: PublicArticleCard[];
    current_page: number;
    last_page: number;
    links: { url: string | null; label: string; active: boolean }[];
};

type Props = {
    articles: PublicArticlePaginator;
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

function paginationLabel(label: string): string {
    if (label.includes('Previous')) {
        return 'আগের';
    }

    if (label.includes('Next')) {
        return 'পরের';
    }

    return label.replaceAll('&laquo;', '').replaceAll('&raquo;', '').trim();
}

export function ArticleList({ articles }: Props) {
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
                {articles.data.map((article) => (
                    <article
                        key={article.id}
                        className="overflow-hidden rounded-lg border bg-card"
                    >
                        {article.featured_image?.url && (
                            <Link
                                href={articleRoute({
                                    id: article.id,
                                    slug: article.slug,
                                })}
                            >
                                <img
                                    src={article.featured_image.url}
                                    alt={article.featured_image.alt ?? ''}
                                    className="aspect-video w-full object-cover"
                                    loading="lazy"
                                />
                            </Link>
                        )}
                        <div className="space-y-3 p-4">
                            {article.category &&
                                (article.category.slug ? (
                                    <Link
                                        href={categoryRoute({
                                            slug: article.category.slug,
                                        })}
                                        className="text-sm font-semibold text-primary hover:underline"
                                    >
                                        {article.category.name}
                                    </Link>
                                ) : (
                                    <span className="text-sm font-semibold text-primary">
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
                                                    slug: article.author.slug,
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
                                {formatDhakaDate(article.published_at) && (
                                    <time
                                        dateTime={
                                            article.published_at ?? undefined
                                        }
                                    >
                                        {formatDhakaDate(article.published_at)}
                                    </time>
                                )}
                            </div>
                        </div>
                    </article>
                ))}
            </div>
            {articles.last_page > 1 && (
                <nav
                    aria-label="সংবাদ পৃষ্ঠা"
                    className="flex flex-wrap justify-center gap-2"
                >
                    {articles.links.map((link, index) =>
                        link.url ? (
                            <Link
                                key={`${link.label}-${index}`}
                                href={link.url}
                                aria-current={link.active ? 'page' : undefined}
                                className={`rounded border px-3 py-2 text-sm ${
                                    link.active
                                        ? 'border-primary bg-primary text-primary-foreground'
                                        : 'hover:bg-muted'
                                }`}
                            >
                                {paginationLabel(link.label)}
                            </Link>
                        ) : (
                            <span
                                key={`${link.label}-${index}`}
                                aria-disabled="true"
                                className="rounded border px-3 py-2 text-sm opacity-50"
                            >
                                {paginationLabel(link.label)}
                            </span>
                        ),
                    )}
                </nav>
            )}
        </div>
    );
}
