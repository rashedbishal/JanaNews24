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
        <section
            aria-labelledby="related-articles-heading"
            className="space-y-4"
        >
            <h2 id="related-articles-heading" className="text-xl font-bold">
                আরও পড়ুন
            </h2>
            <ul className="grid gap-4 sm:grid-cols-2">
                {articles.map((article) => (
                    <li key={article.id} className="rounded-lg border p-4">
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
                            <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                                {article.summary}
                            </p>
                        )}
                    </li>
                ))}
            </ul>
        </section>
    );
}
