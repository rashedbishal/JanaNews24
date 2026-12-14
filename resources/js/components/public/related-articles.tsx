import { Link } from '@inertiajs/react';
import { show as articleRoute } from '@/routes/public/articles';
import type { PublicArticleCard } from '@/types/public';

export function RelatedArticles({
    articles,
}: {
    articles: PublicArticleCard[];
}) {
    if (articles.length === 0) {
        return null;
    }

    return (
        <aside
            aria-labelledby="related-articles-heading"
            className="lg:sticky lg:top-16 lg:max-h-[calc(100svh-5rem)] lg:overflow-y-auto"
        >
            <h2
                id="related-articles-heading"
                className="border-b-2 border-foreground pb-1.5 text-xl font-bold"
            >
                আরও পড়ুন
            </h2>
            <ul className="divide-y">
                {articles.map((article) => (
                    <li key={article.id} className="py-3">
                        <Link
                            href={articleRoute({
                                id: article.id,
                                slug: article.slug,
                            })}
                            className="font-semibold hover:text-primary"
                        >
                            {article.title}
                        </Link>
                        {article.summary && (
                            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                                {article.summary}
                            </p>
                        )}
                    </li>
                ))}
            </ul>
        </aside>
    );
}
