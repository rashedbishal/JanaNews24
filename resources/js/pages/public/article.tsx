import { Head } from '@inertiajs/react';
import {
    ArticleBody,
    type ArticleBodyContent,
} from '@/components/public/article-body';
import { ArticleCorrections } from '@/components/public/article-corrections';

type Props = {
    article: {
        id: number;
        title: string;
        slug: string;
        subtitle: string | null;
        summary: string | null;
        body: ArticleBodyContent;
        meta_title: string | null;
        meta_description: string | null;
        canonical_url: string;
        is_sponsored: boolean;
        sponsor_name: string | null;
        published_at: string | null;
        content_updated_at: string | null;
        category: { name: string; slug: string } | null;
        reporter_name: string | null;
        authors: { name: string; slug: string }[];
        featured_image: {
            url: string;
            alt: string | null;
            caption: string | null;
            credit: string | null;
        } | null;
        corrections: {
            id: number;
            correction_note: string;
            previous_text: string | null;
            corrected_text: string | null;
            created_at: string;
        }[];
    };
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

export default function PublicArticle({ article }: Props) {
    return (
        <>
            <Head title={article.meta_title || article.title}>
                {article.meta_description && (
                    <meta
                        head-key="description"
                        name="description"
                        content={article.meta_description}
                    />
                )}
                <link
                    head-key="canonical"
                    rel="canonical"
                    href={article.canonical_url}
                />
            </Head>
            <main className="mx-auto max-w-4xl space-y-8 px-5 py-10">
                <article className="space-y-6">
                    <header className="space-y-4">
                        {article.category && (
                            <p className="text-sm font-semibold text-primary">
                                {article.category.name}
                            </p>
                        )}
                        <h1 className="text-3xl leading-tight font-bold md:text-5xl">
                            {article.title}
                        </h1>
                        {article.subtitle && (
                            <p className="text-xl text-muted-foreground">
                                {article.subtitle}
                            </p>
                        )}
                        {article.summary && (
                            <p className="text-lg leading-relaxed">
                                {article.summary}
                            </p>
                        )}
                        <div className="flex flex-wrap gap-x-3 text-sm text-muted-foreground">
                            {article.authors.map((author) => (
                                <span key={author.slug}>{author.name}</span>
                            ))}
                            {!article.authors.length &&
                                article.reporter_name && (
                                    <span>{article.reporter_name}</span>
                                )}
                            {formatDhakaDate(article.published_at) && (
                                <time
                                    dateTime={article.published_at ?? undefined}
                                >
                                    {formatDhakaDate(article.published_at)}
                                </time>
                            )}
                            {article.content_updated_at && (
                                <span>
                                    হালনাগাদ:{' '}
                                    {formatDhakaDate(
                                        article.content_updated_at,
                                    )}
                                </span>
                            )}
                        </div>
                        {article.is_sponsored && (
                            <p className="rounded bg-muted px-3 py-2 text-sm">
                                স্পনসরকৃত সংবাদ
                                {article.sponsor_name
                                    ? ` · ${article.sponsor_name}`
                                    : ''}
                            </p>
                        )}
                    </header>
                    {article.featured_image && (
                        <figure>
                            <img
                                src={article.featured_image.url}
                                alt={article.featured_image.alt ?? ''}
                                className="h-auto w-full rounded-lg"
                                loading="eager"
                            />
                            {(article.featured_image.caption ||
                                article.featured_image.credit) && (
                                <figcaption className="mt-2 text-center text-sm text-muted-foreground">
                                    {article.featured_image.caption}
                                    {article.featured_image.caption &&
                                    article.featured_image.credit
                                        ? ' · '
                                        : ''}
                                    {article.featured_image.credit}
                                </figcaption>
                            )}
                        </figure>
                    )}
                    <ArticleBody content={article.body} />
                </article>
                <ArticleCorrections corrections={article.corrections} />
            </main>
        </>
    );
}
