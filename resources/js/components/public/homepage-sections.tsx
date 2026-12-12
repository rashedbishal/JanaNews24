import { Fragment } from 'react';
import { Link } from '@inertiajs/react';
import { AdSlot } from '@/components/public/ad-slot';
import { show as articleRoute } from '@/routes/public/articles';
import { show as categoryRoute } from '@/routes/public/categories';
import type { HomepageSection, PublicArticleCard } from '@/types/public';

type Props = {
    sections: HomepageSection[];
};

function articleHref(article: PublicArticleCard) {
    return articleRoute({ id: article.id, slug: article.slug });
}

function ArticleTitle({
    article,
    className,
}: {
    article: PublicArticleCard;
    className: string;
}) {
    return (
        <Link
            href={articleHref(article)}
            className={`${className} hover:text-primary`}
        >
            {article.title}
        </Link>
    );
}

function ArticleImage({
    article,
    className,
}: {
    article: PublicArticleCard;
    className: string;
}) {
    if (!article.featured_image?.url) {
        return null;
    }

    return (
        <Link href={articleHref(article)} className="block overflow-hidden">
            <img
                src={article.featured_image.url}
                alt={article.featured_image.alt ?? ''}
                className={className}
                loading="lazy"
            />
        </Link>
    );
}

function FeaturedBadge() {
    return (
        <span className="rounded bg-primary/10 px-2 py-1 text-xs font-semibold text-primary">
            বিশেষ সংবাদ
        </span>
    );
}

function FeatureArticle({
    article,
    isFeatured,
}: {
    article: PublicArticleCard;
    isFeatured: boolean;
}) {
    return (
        <article className="overflow-hidden rounded-lg border bg-card">
            <ArticleImage
                article={article}
                className="aspect-video w-full object-cover"
            />
            <div className="space-y-3 p-5">
                {article.category && (
                    <span className="text-sm font-semibold text-primary">
                        {article.category.name}
                    </span>
                )}
                {isFeatured && <FeaturedBadge />}
                {article.is_sponsored && (
                    <span className="rounded bg-muted px-2 py-1 text-xs">
                        স্পনসরকৃত
                    </span>
                )}
                <ArticleTitle
                    article={article}
                    className="block text-2xl leading-snug font-bold md:text-3xl"
                />
                {article.summary && (
                    <p className="line-clamp-3 leading-relaxed text-muted-foreground">
                        {article.summary}
                    </p>
                )}
            </div>
        </article>
    );
}

function CompactArticle({
    article,
    isFeatured,
}: {
    article: PublicArticleCard;
    isFeatured: boolean;
}) {
    return (
        <article className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3 border-b pb-3 last:border-b-0">
            {article.featured_image?.url && (
                <ArticleImage
                    article={article}
                    className="aspect-video w-full rounded object-cover"
                />
            )}
            <div className="space-y-2">
                {article.category && (
                    <p className="text-xs font-semibold text-primary">
                        {article.category.name}
                    </p>
                )}
                {isFeatured && <FeaturedBadge />}
                {article.is_sponsored && (
                    <span className="rounded bg-muted px-2 py-1 text-xs">
                        স্পনসরকৃত
                    </span>
                )}
                <ArticleTitle
                    article={article}
                    className="block leading-snug font-semibold"
                />
            </div>
        </article>
    );
}

function GridArticle({
    article,
    isFeatured,
}: {
    article: PublicArticleCard;
    isFeatured: boolean;
}) {
    return (
        <article className="overflow-hidden rounded-lg border bg-card">
            <ArticleImage
                article={article}
                className="aspect-video w-full object-cover"
            />
            <div className="p-4">
                {isFeatured && <FeaturedBadge />}
                {article.is_sponsored && (
                    <span className="rounded bg-muted px-2 py-1 text-xs">
                        স্পনসরকৃত
                    </span>
                )}
                <ArticleTitle
                    article={article}
                    className="block leading-snug font-semibold"
                />
            </div>
        </article>
    );
}

function SectionArticles({ section }: { section: HomepageSection }) {
    const featuredArticle =
        section.featured_article_id === null
            ? undefined
            : section.items.find(
                  (article) => article.id === section.featured_article_id,
              );
    const lead = featuredArticle ?? section.items[0];
    const remaining = section.items.filter(
        (article) => article.id !== lead?.id,
    );
    const isFeatured = (article: PublicArticleCard) =>
        article.id === section.featured_article_id;

    switch (section.layout_type) {
        case 'lead':
            return lead ? (
                <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
                    <FeatureArticle
                        article={lead}
                        isFeatured={isFeatured(lead)}
                    />
                    {remaining.length > 0 && (
                        <div className="space-y-4">
                            {remaining.slice(0, 4).map((article) => (
                                <CompactArticle
                                    key={article.id}
                                    article={article}
                                    isFeatured={isFeatured(article)}
                                />
                            ))}
                        </div>
                    )}
                </div>
            ) : null;
        case 'category-block':
            return lead ? (
                <div className="grid gap-5 lg:grid-cols-2">
                    <FeatureArticle
                        article={lead}
                        isFeatured={isFeatured(lead)}
                    />
                    <div className="space-y-4">
                        {remaining.map((article) => (
                            <CompactArticle
                                key={article.id}
                                article={article}
                                isFeatured={isFeatured(article)}
                            />
                        ))}
                    </div>
                </div>
            ) : null;
        case 'list':
            return (
                <div className="space-y-4">
                    {section.items.map((article) => (
                        <CompactArticle
                            key={article.id}
                            article={article}
                            isFeatured={isFeatured(article)}
                        />
                    ))}
                </div>
            );
        case 'ticker-list':
            return (
                <ul className="divide-y rounded-lg border bg-card px-4">
                    {section.items.map((article) => (
                        <li key={article.id} className="py-3">
                            {isFeatured(article) && <FeaturedBadge />}
                            {article.is_sponsored && (
                                <span className="mr-2 rounded bg-muted px-2 py-1 text-xs">
                                    স্পনসরকৃত
                                </span>
                            )}
                            <ArticleTitle
                                article={article}
                                className="font-semibold"
                            />
                        </li>
                    ))}
                </ul>
            );
        case 'grid-4':
        case 'grid':
            return (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {section.items.map((article) => (
                        <GridArticle
                            key={article.id}
                            article={article}
                            isFeatured={isFeatured(article)}
                        />
                    ))}
                </div>
            );
        default:
            return (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {section.items.map((article) => (
                        <GridArticle
                            key={article.id}
                            article={article}
                            isFeatured={isFeatured(article)}
                        />
                    ))}
                </div>
            );
    }
}

export function HomepageSections({ sections }: Props) {
    if (sections.length === 0) {
        return (
            <p className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
                এই মুহূর্তে কোনো প্রকাশিত সংবাদ নেই।
            </p>
        );
    }

    return (
        <div className="space-y-10">
            {sections.map((section, index) => (
                <Fragment key={section.id}>
                    <section aria-labelledby={`section-${section.id}`}>
                        <div className="mb-4 flex items-center justify-between gap-4 border-b pb-2">
                            <h2
                                id={`section-${section.id}`}
                                className="text-xl font-bold md:text-2xl"
                            >
                                {section.source_category?.slug ? (
                                    <Link
                                        href={categoryRoute({
                                            slug: section.source_category.slug,
                                        })}
                                        className="hover:text-primary"
                                    >
                                        {section.name}
                                    </Link>
                                ) : (
                                    section.name
                                )}
                            </h2>
                        </div>
                        <SectionArticles section={section} />
                    </section>
                    {index === 0 && <AdSlot placementKey="home_mid_1" />}
                    {index === 2 && <AdSlot placementKey="home_mid_2" />}
                </Fragment>
            ))}
        </div>
    );
}
