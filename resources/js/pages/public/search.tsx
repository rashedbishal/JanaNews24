import { SeoHead } from '@/components/public/seo-head';
import { Link, router } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { show as articleRoute } from '@/routes/public/articles';
import { search as searchRoute } from '@/routes/public';
import type { PublicArticleCard, SeoMetadata } from '@/types/public';

type SearchArticle = PublicArticleCard & { snippet: string };
type SearchPaginator = {
    data: SearchArticle[];
    current_page: number;
    last_page: number;
    total: number;
    links: { url: string | null; label: string; active: boolean }[];
};
type CategoryOption = { name: string; slug: string };

type Props = {
    seo: SeoMetadata;
    title: string;
    query: string;
    filters: {
        category: string | null;
        from: string | null;
        to: string | null;
    };
    categories: CategoryOption[];
    highlight_terms: string[];
    articles: SearchPaginator;
};

function escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function HighlightedText({ text, terms }: { text: string; terms: string[] }) {
    const usableTerms = terms.filter((term) => term !== '');

    if (usableTerms.length === 0) {
        return text;
    }

    const expression = new RegExp(
        `(${usableTerms.map(escapeRegex).join('|')})`,
        'giu',
    );

    return (
        <>
            {text.split(expression).map((part, index) =>
                usableTerms.some(
                    (term) =>
                        part.toLocaleLowerCase() === term.toLocaleLowerCase(),
                ) ? (
                    <mark
                        key={`${part}-${index}`}
                        className="rounded bg-yellow-200 px-0.5"
                    >
                        {part}
                    </mark>
                ) : (
                    part
                ),
            )}
        </>
    );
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

export default function SearchPage({
    seo,
    title,
    query,
    filters,
    categories,
    highlight_terms,
    articles,
}: Props) {
    // An Inertia visit adds one history entry; the native submit added two.
    // The action and method remain for readers without JavaScript.
    function submit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        const values = Object.fromEntries(
            [...new FormData(event.currentTarget)].filter(
                ([, value]) => value !== '',
            ),
        ) as Record<string, string>;

        router.get(searchRoute.url(), values);
    }

    return (
        <>
            <SeoHead seo={seo} />
            <main className="mx-auto max-w-7xl space-y-8 px-4 py-8">
                <header className="space-y-2">
                    <h1 className="text-3xl font-bold">{title}</h1>
                    <p className="text-muted-foreground">
                        প্রকাশিত সংবাদে শিরোনাম ও বিবরণ দিয়ে খুঁজুন।
                    </p>
                </header>

                <form
                    // Remounts so the fields follow the URL on back and forward.
                    key={JSON.stringify([query, filters])}
                    onSubmit={submit}
                    action={searchRoute().url}
                    method="get"
                    className="grid gap-4 rounded-lg border bg-card p-5 md:grid-cols-2 lg:grid-cols-4"
                >
                    <label className="grid gap-2 lg:col-span-2">
                        <span className="text-sm font-medium">খোঁজার শব্দ</span>
                        <input
                            name="q"
                            defaultValue={query}
                            maxLength={100}
                            required
                            className="h-10 rounded-md border bg-background px-3"
                            placeholder="সংবাদ খুঁজুন"
                        />
                    </label>
                    <label className="grid gap-2">
                        <span className="text-sm font-medium">বিভাগ</span>
                        <select
                            name="category"
                            defaultValue={filters.category ?? ''}
                            className="h-10 rounded-md border bg-background px-3"
                        >
                            <option value="">সব বিভাগ</option>
                            {categories.map((category) => (
                                <option
                                    key={category.slug}
                                    value={category.slug}
                                >
                                    {category.name}
                                </option>
                            ))}
                        </select>
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                        <label className="grid gap-2">
                            <span className="text-sm font-medium">
                                শুরুর তারিখ
                            </span>
                            <input
                                type="date"
                                name="from"
                                defaultValue={filters.from ?? ''}
                                className="h-10 min-w-0 rounded-md border bg-background px-2"
                            />
                        </label>
                        <label className="grid gap-2">
                            <span className="text-sm font-medium">
                                শেষের তারিখ
                            </span>
                            <input
                                type="date"
                                name="to"
                                defaultValue={filters.to ?? ''}
                                className="h-10 min-w-0 rounded-md border bg-background px-2"
                            />
                        </label>
                    </div>
                    <button
                        type="submit"
                        className="h-10 rounded-md bg-primary px-4 font-semibold text-primary-foreground md:col-span-2 lg:col-span-4 lg:justify-self-start"
                    >
                        খুঁজুন
                    </button>
                </form>

                <p aria-live="polite" className="text-sm text-muted-foreground">
                    মোট {articles.total.toLocaleString('bn-BD')}টি সংবাদ
                </p>

                {articles.data.length === 0 ? (
                    <p className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
                        কোনো প্রকাশিত সংবাদ পাওয়া যায়নি।
                    </p>
                ) : (
                    <div className="space-y-8">
                        <div className="grid gap-5 md:grid-cols-2">
                            {articles.data.map((article) => (
                                <article
                                    key={article.id}
                                    className="space-y-3 rounded-lg border bg-card p-5"
                                >
                                    {article.category && (
                                        <p className="text-sm font-semibold text-primary">
                                            {article.category.name}
                                        </p>
                                    )}
                                    <h2 className="text-xl leading-snug font-bold">
                                        <Link
                                            href={articleRoute({
                                                id: article.id,
                                                slug: article.slug,
                                            })}
                                            className="hover:text-primary"
                                        >
                                            <HighlightedText
                                                text={article.title}
                                                terms={highlight_terms}
                                            />
                                        </Link>
                                    </h2>
                                    {article.snippet && (
                                        <p className="leading-relaxed text-muted-foreground">
                                            <HighlightedText
                                                text={article.snippet}
                                                terms={highlight_terms}
                                            />
                                        </p>
                                    )}
                                    {article.published_at && (
                                        <time
                                            dateTime={article.published_at}
                                            className="text-xs text-muted-foreground"
                                        >
                                            {new Date(
                                                article.published_at,
                                            ).toLocaleString('bn-BD', {
                                                timeZone: 'Asia/Dhaka',
                                            })}
                                        </time>
                                    )}
                                </article>
                            ))}
                        </div>
                        {articles.last_page > 1 && (
                            <nav
                                aria-label="অনুসন্ধানের পৃষ্ঠা"
                                className="flex flex-wrap justify-center gap-2"
                            >
                                {articles.links.map((link, index) =>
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
                )}
            </main>
        </>
    );
}
