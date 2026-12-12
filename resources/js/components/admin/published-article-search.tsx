import { useState, type FormEvent } from 'react';
import { searchPublished } from '@/routes/admin/articles';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export type PublishedArticleOption = {
    id: number;
    title: string;
    slug: string;
    published_at: string | null;
};

type Props = {
    onSelect: (article: PublishedArticleOption) => void;
};

function isArticleList(value: unknown): value is {
    articles: PublishedArticleOption[];
} {
    if (typeof value !== 'object' || value === null || !('articles' in value)) {
        return false;
    }

    return (
        Array.isArray(value.articles) &&
        value.articles.every(
            (article) =>
                typeof article === 'object' &&
                article !== null &&
                'id' in article &&
                typeof article.id === 'number' &&
                'title' in article &&
                typeof article.title === 'string' &&
                'slug' in article &&
                typeof article.slug === 'string' &&
                'published_at' in article &&
                (typeof article.published_at === 'string' ||
                    article.published_at === null),
        )
    );
}

export function PublishedArticleSearch({ onSelect }: Props) {
    const [query, setQuery] = useState('');
    const [articles, setArticles] = useState<PublishedArticleOption[]>([]);
    const [error, setError] = useState('');
    const [processing, setProcessing] = useState(false);

    async function search(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const searchTerm = query.trim();

        if (searchTerm === '') {
            setArticles([]);
            setError('সংবাদ খুঁজতে শিরোনামের কিছু অংশ লিখুন।');
            return;
        }

        setError('');
        setProcessing(true);

        try {
            const response = await fetch(
                searchPublished.url({ query: { q: searchTerm } }),
                { headers: { Accept: 'application/json' } },
            );

            if (!response.ok) {
                throw new Error(
                    response.status === 403
                        ? 'প্রকাশিত সংবাদ খোঁজার অনুমতি নেই।'
                        : 'প্রকাশিত সংবাদ খোঁজার অনুরোধ ব্যর্থ হয়েছে।',
                );
            }

            const payload: unknown = await response.json();

            if (!isArticleList(payload)) {
                throw new Error('সংবাদ অনুসন্ধানের উত্তরটি সঠিক নয়।');
            }

            setArticles(payload.articles);
        } catch (caught) {
            setArticles([]);
            setError(
                caught instanceof Error
                    ? caught.message
                    : 'সংবাদ অনুসন্ধানের সময় অপ্রত্যাশিত ত্রুটি হয়েছে।',
            );
        } finally {
            setProcessing(false);
        }
    }

    return (
        <div className="space-y-3">
            <form onSubmit={search} className="flex flex-wrap gap-2">
                <Input
                    value={query}
                    onChange={(event) => setQuery(event.currentTarget.value)}
                    aria-label="প্রকাশিত সংবাদ খুঁজুন"
                    placeholder="শিরোনাম লিখে খুঁজুন"
                    maxLength={100}
                />
                <Button type="submit" variant="outline" disabled={processing}>
                    {processing ? 'খোঁজা হচ্ছে…' : 'খুঁজুন'}
                </Button>
            </form>
            {error && (
                <p role="alert" className="text-sm text-destructive">
                    {error}
                </p>
            )}
            {articles.length > 0 && (
                <ul className="max-h-64 space-y-2 overflow-y-auto rounded-md border p-2">
                    {articles.map((article) => (
                        <li key={article.id}>
                            <button
                                type="button"
                                onClick={() => onSelect(article)}
                                className="w-full rounded px-3 py-2 text-left text-sm hover:bg-muted"
                            >
                                <span className="block font-medium">
                                    {article.title}
                                </span>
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
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            {query.trim() !== '' &&
                articles.length === 0 &&
                !error &&
                !processing && (
                    <p className="text-sm text-muted-foreground">
                        কোনো প্রকাশিত সংবাদ পাওয়া যায়নি।
                    </p>
                )}
        </div>
    );
}
