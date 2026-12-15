import { Fragment, type ReactNode } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { AdSlot } from '@/components/public/ad-slot';
import { NewsTimeline } from '@/components/public/news-timeline';
import { toBanglaDigits } from '@/lib/bangla';
import { responsiveImageProps } from '@/lib/responsive-image';
import { show as articleRoute } from '@/routes/public/articles';
import { show as categoryRoute } from '@/routes/public/categories';
import type {
    HomepageSection,
    PublicArticleCard,
    PublicSite,
} from '@/types/public';
import type { PageProps } from '@/types/ui';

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
                {...responsiveImageProps(
                    article.featured_image,
                    '(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw',
                )}
                alt={article.featured_image.alt ?? ''}
                className={className}
                loading="lazy"
            />
        </Link>
    );
}

type CardProps = {
    article: PublicArticleCard;
    isFeatured: boolean;
};

function Labels({ article, isFeatured }: CardProps) {
    if (!article.category && !isFeatured && !article.is_sponsored) {
        return null;
    }

    return (
        <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-kicker">
            {article.category && <span>{article.category.name}</span>}
            {isFeatured && (
                <span className="rounded bg-muted px-2 py-0.5 text-xs text-primary">
                    বিশেষ সংবাদ
                </span>
            )}
            {article.is_sponsored && (
                <span className="rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                    স্পনসরকৃত
                </span>
            )}
        </p>
    );
}

function FeatureArticle({ article, isFeatured }: CardProps) {
    const hasImage = Boolean(article.featured_image?.url);

    return (
        <div className="@container">
            {/* Side by side in a wide column, so the headline is on screen. */}
            <article
                className={`grid gap-3 ${
                    hasImage
                        ? '@3xl:grid-cols-[3fr_2fr] @3xl:items-start @3xl:gap-6'
                        : ''
                }`}
            >
                {article.featured_image?.url && (
                    <Link href={articleHref(article)} className="block">
                        <img
                            {...responsiveImageProps(
                                article.featured_image,
                                '(min-width: 1024px) 50vw, 100vw',
                            )}
                            alt={article.featured_image.alt ?? ''}
                            className="aspect-video w-full rounded-md object-cover"
                            fetchPriority="high"
                        />
                    </Link>
                )}
                <div className="space-y-3">
                    <Labels article={article} isFeatured={isFeatured} />
                    <h3 className="text-2xl leading-snug font-extrabold md:text-3xl md:leading-snug">
                        <ArticleTitle article={article} className="block" />
                    </h3>
                    {article.summary && (
                        <p className="line-clamp-4 text-lg leading-relaxed text-muted-foreground">
                            {article.summary}
                        </p>
                    )}
                    {article.author && (
                        <p className="text-sm text-muted-foreground">
                            {article.author.name}
                        </p>
                    )}
                </div>
            </article>
        </div>
    );
}

function CompactArticle({ article, isFeatured }: CardProps) {
    return (
        <article className="flex gap-3 border-b pb-3 last:border-b-0">
            <div className="min-w-0 flex-1 space-y-1">
                <Labels article={article} isFeatured={isFeatured} />
                <ArticleTitle
                    article={article}
                    className="block leading-snug font-semibold"
                />
            </div>
            {article.featured_image?.url && (
                <div className="w-28 shrink-0">
                    <ArticleImage
                        article={article}
                        className="aspect-4/3 w-full rounded-md object-cover"
                    />
                </div>
            )}
        </article>
    );
}

function GridArticle({ article, isFeatured }: CardProps) {
    return (
        <article className="space-y-2 border-b pb-4">
            <ArticleImage
                article={article}
                className="aspect-3/2 w-full rounded-md object-cover"
            />
            <Labels article={article} isFeatured={isFeatured} />
            <h3 className="text-lg leading-snug font-bold">
                <ArticleTitle article={article} className="block" />
            </h3>
        </article>
    );
}

function NumberedArticles({ section }: { section: HomepageSection }) {
    return (
        <ol className="grid gap-x-7 gap-y-5 md:grid-cols-2 lg:grid-cols-3">
            {section.items.map((article, index) => (
                <li key={article.id} className="flex gap-4 border-b pb-4">
                    <span
                        aria-hidden="true"
                        className="w-8 shrink-0 font-serif text-3xl leading-tight font-extrabold text-primary"
                    >
                        {toBanglaDigits(index + 1)}
                    </span>
                    <div className="min-w-0 space-y-1">
                        <ArticleTitle
                            article={article}
                            className="block text-lg leading-snug font-semibold"
                        />
                        <Labels
                            article={article}
                            isFeatured={
                                article.id === section.featured_article_id
                            }
                        />
                    </div>
                </li>
            ))}
        </ol>
    );
}

function pickLead(section: HomepageSection) {
    const lead =
        section.items.find(
            (article) => article.id === section.featured_article_id,
        ) ?? section.items[0];

    return {
        lead,
        remaining: section.items.filter((article) => article.id !== lead?.id),
    };
}

function SectionArticles({ section }: { section: HomepageSection }) {
    const { lead, remaining } = pickLead(section);
    const isFeatured = (article: PublicArticleCard) =>
        article.id === section.featured_article_id;
    const compact = (article: PublicArticleCard) => (
        <CompactArticle
            key={article.id}
            article={article}
            isFeatured={isFeatured(article)}
        />
    );
    const grid = (article: PublicArticleCard) => (
        <GridArticle
            key={article.id}
            article={article}
            isFeatured={isFeatured(article)}
        />
    );

    switch (section.layout_type) {
        case 'lead':
        case 'category-block':
            return lead ? (
                <div className="grid gap-6 lg:grid-cols-2">
                    <FeatureArticle
                        article={lead}
                        isFeatured={isFeatured(lead)}
                    />
                    <div className="space-y-3">{remaining.map(compact)}</div>
                </div>
            ) : null;
        case 'list':
            return (
                <div className="grid gap-x-8 gap-y-3 md:grid-cols-2">
                    {section.items.map(compact)}
                </div>
            );
        case 'ticker-list':
            return (
                <ul className="divide-y rounded-xl border bg-card px-4">
                    {section.items.map((article) => (
                        <li key={article.id} className="space-y-1 py-3">
                            <Labels
                                article={article}
                                isFeatured={isFeatured(article)}
                            />
                            <ArticleTitle
                                article={article}
                                className="font-semibold"
                            />
                        </li>
                    ))}
                </ul>
            );
        case 'grid':
            if (section.source_type === 'manual') {
                return <NumberedArticles section={section} />;
            }

            return (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {section.items.map(grid)}
                </div>
            );
        case 'grid-4':
            return (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {section.items.map(grid)}
                </div>
            );
        default:
            return (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {section.items.map(grid)}
                </div>
            );
    }
}

function SectionHeading({ section }: { section: HomepageSection }) {
    return (
        <h2
            id={`section-${section.id}`}
            className="mb-4 border-b-2 border-foreground pb-2 text-2xl font-bold"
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
    );
}

/** A category section shown as one column: a lead story, then headlines. */
function CategoryColumn({ section }: { section: HomepageSection }) {
    const { lead, remaining } = pickLead(section);

    return (
        <section aria-labelledby={`section-${section.id}`}>
            <SectionHeading section={section} />
            {lead && (
                <div className="space-y-3">
                    <ArticleImage
                        article={lead}
                        className="aspect-3/2 w-full rounded-md object-cover"
                    />
                    {lead.is_sponsored && (
                        <span className="rounded bg-muted px-2 py-0.5 text-xs">
                            স্পনসরকৃত
                        </span>
                    )}
                    <h3 className="text-xl leading-snug font-bold">
                        <ArticleTitle article={lead} className="block" />
                    </h3>
                    <ul className="divide-y border-t">
                        {remaining.map((article) => (
                            <li key={article.id} className="py-2.5">
                                {article.is_sponsored && (
                                    <span className="mr-1.5 rounded bg-muted px-1.5 text-xs">
                                        স্পনসরকৃত
                                    </span>
                                )}
                                <ArticleTitle
                                    article={article}
                                    className="font-medium"
                                />
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </section>
    );
}

function Hero({
    lead: leadSection,
    latest,
}: {
    lead: HomepageSection;
    latest: HomepageSection | undefined;
}) {
    const { publicSite } =
        usePage<PageProps<{ publicSite?: PublicSite }>>().props;
    const { lead, remaining } = pickLead(leadSection);

    if (!lead) {
        return null;
    }

    return (
        <section
            aria-labelledby={`section-${leadSection.id}`}
            className="flex flex-wrap items-start gap-7"
        >
            <h2 id={`section-${leadSection.id}`} className="sr-only">
                {leadSection.name}
            </h2>
            <div className="min-w-0 flex-[999_1_30rem]">
                <FeatureArticle
                    article={lead}
                    isFeatured={lead.id === leadSection.featured_article_id}
                />
            </div>
            {remaining.length > 0 && (
                <div className="flex-[1_1_16rem] space-y-4">
                    {remaining.map((article) => (
                        <CompactArticle
                            key={article.id}
                            article={article}
                            isFeatured={
                                article.id === leadSection.featured_article_id
                            }
                        />
                    ))}
                </div>
            )}
            {latest && publicSite && (
                <div className="flex-[1_1_18rem]">
                    <NewsTimeline
                        articles={latest.items}
                        dayPeriods={publicSite.day_periods}
                        serverTime={publicSite.server_time}
                    />
                </div>
            )}
        </section>
    );
}

function isColumn(section: HomepageSection) {
    return section.source_type === 'category' && section.layout_type === 'grid';
}

export function HomepageSections({ sections }: Props) {
    const filled = sections.filter((section) => section.items.length > 0);

    if (filled.length === 0) {
        return (
            <p className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
                এই মুহূর্তে কোনো প্রকাশিত সংবাদ নেই।
            </p>
        );
    }

    const lead = filled.find((section) => section.layout_type === 'lead');
    const latest = lead
        ? filled.find((section) => section.source_type === 'latest')
        : undefined;
    // Neighbouring category sections share one row of columns.
    const rows: HomepageSection[][] = [];

    for (const section of filled) {
        if (section === lead || section === latest) {
            continue;
        }

        const previous = rows.at(-1);

        if (previous && isColumn(previous[0]) && isColumn(section)) {
            previous.push(section);
        } else {
            rows.push([section]);
        }
    }

    const blocks: ReactNode[] = rows.map((row) =>
        isColumn(row[0]) ? (
            <div
                key={row[0].id}
                className="grid gap-8 md:grid-cols-2 lg:grid-cols-3"
            >
                {row.map((section) => (
                    <CategoryColumn key={section.id} section={section} />
                ))}
            </div>
        ) : (
            <section key={row[0].id} aria-labelledby={`section-${row[0].id}`}>
                <SectionHeading section={row[0]} />
                <SectionArticles section={row[0]} />
            </section>
        ),
    );

    return (
        <div className="space-y-12">
            {lead && <Hero lead={lead} latest={latest} />}
            <AdSlot placementKey="home_mid_1" />
            {blocks.map((block, index) => (
                <Fragment key={rows[index][0].id}>
                    {block}
                    {index === 1 && <AdSlot placementKey="home_mid_2" />}
                </Fragment>
            ))}
        </div>
    );
}
