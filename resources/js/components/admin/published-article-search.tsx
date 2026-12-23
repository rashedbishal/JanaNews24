import { useState } from 'react';
import { requestErrorMessage } from '@/lib/request-error';
import { searchPublished } from '@/routes/admin/articles';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useT } from '@/i18n';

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
    const { t, formatDateTime } = useT();
    const [query, setQuery] = useState('');
    const [articles, setArticles] = useState<PublishedArticleOption[]>([]);
    const [error, setError] = useState('');
    const [processing, setProcessing] = useState(false);

    async function search() {
        const searchTerm = query.trim();

        if (searchTerm === '') {
            setArticles([]);
            setError(t('articles.message_de665d46be'));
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
                        ? t('articles.message_dcb19860fc')
                        : t('articles.message_639557f003'),
                );
            }

            const payload: unknown = await response.json();

            if (!isArticleList(payload)) {
                throw new Error(t('articles.message_ef493b22e3'));
            }

            setArticles(payload.articles);
        } catch (caught) {
            setArticles([]);
            setError(
                requestErrorMessage(
                    caught,
                    t('articles.message_b4e3228f60'),
                    t('common.error.offline'),
                ),
            );
        } finally {
            setProcessing(false);
        }
    }

    return (
        <div data-admin-published-article-search className="space-y-3">
            <div className="flex flex-wrap gap-2">
                <Input
                    value={query}
                    onChange={(event) => setQuery(event.currentTarget.value)}
                    onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                            event.preventDefault();
                            void search();
                        }
                    }}
                    aria-label={t('articles.message_c1406148d6')}
                    placeholder={t('articles.message_5548b8389f')}
                    maxLength={100}
                />
                <Button
                    type="button"
                    variant="outline"
                    disabled={processing}
                    onClick={() => void search()}
                >
                    {processing
                        ? t('articles.message_54ee6f0629')
                        : t('articles.message_ea80adbeff')}
                </Button>
            </div>
            {error && (
                <p role="alert" className="text-sm text-destructive">
                    {error}
                </p>
            )}
            {articles.length > 0 && (
                <ul
                    data-admin-article-search-results
                    className="max-h-64 space-y-2 overflow-y-auto rounded-md border p-2"
                >
                    {articles.map((article) => (
                        <li key={article.id}>
                            <button
                                type="button"
                                onClick={() => onSelect(article)}
                                data-admin-article-search-result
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
                                        {formatDateTime(article.published_at)}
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
                    <p
                        data-admin-article-search-empty
                        className="text-sm text-muted-foreground"
                    >
                        {t('articles.message_a189e67564')}
                    </p>
                )}
        </div>
    );
}
