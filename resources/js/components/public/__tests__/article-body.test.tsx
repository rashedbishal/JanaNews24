import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
    ArticleBody,
    type ArticleBodyContent,
} from '@/components/public/article-body';
import { ArticleByline } from '@/components/public/article-byline';
import { SelfHostedVideo } from '@/components/public/self-hosted-video';

const fixture = JSON.parse(
    readFileSync(
        new URL(
            '../../../../../tests/fixtures/tiptap-article.json',
            import.meta.url,
        ),
        'utf8',
    ),
) as { body: ArticleBodyContent };

describe('ArticleBody', () => {
    it('renders the shared content fixture to safe server-rendered markup', () => {
        const content: ArticleBodyContent = {
            ...fixture.body,
            content: [
                ...(fixture.body.content ?? []),
                {
                    type: 'paragraph',
                    content: [
                        {
                            type: 'text',
                            text: 'External',
                            marks: [
                                {
                                    type: 'link',
                                    attrs: {
                                        href: 'https://outside.example/path',
                                    },
                                },
                            ],
                        },
                    ],
                },
                { type: 'script', text: 'must not render' },
            ],
        };
        const markup = renderToStaticMarkup(
            <ArticleBody
                content={content}
                getArticleHref={(articleId) => `/articles/${articleId}`}
                videoEmbeds={{
                    9: {
                        title: 'ভিডিও শিরোনাম',
                        poster_url: null,
                        credit: null,
                    },
                }}
            />,
        );

        expect(markup).toContain('aria-label="ভিডিও চালান: ভিডিও শিরোনাম"');
        expect(markup).not.toContain('<iframe');
        expect(markup).not.toContain('youtube-nocookie.com');
        expect(markup).toContain('rel="noopener nofollow"');
        expect(markup).not.toContain('must not render');
    });

    it('does not render a facade for an unapproved provider', () => {
        const content: ArticleBodyContent = {
            type: 'doc',
            content: [
                {
                    type: 'videoEmbed',
                    attrs: {
                        externalVideoId: 9,
                        provider: 'untrusted',
                        providerVideoId: 'abc_123',
                        caption: 'অবিশ্বস্ত ভিডিও',
                    },
                },
            ],
        };
        const markup = renderToStaticMarkup(
            <ArticleBody
                content={content}
                videoEmbeds={{
                    9: {
                        title: 'অবিশ্বস্ত ভিডিও',
                        poster_url: null,
                        credit: null,
                    },
                }}
            />,
        );

        expect(markup).not.toContain('অবিশ্বস্ত ভিডিও');
        expect(markup).not.toContain('<iframe');
    });

    it('renders local videos with a poster and no eager preload', () => {
        const markup = renderToStaticMarkup(
            <SelfHostedVideo
                src="/media/report.mp4"
                mimeType="video/mp4"
                title="ভিডিও প্রতিবেদন"
                caption="প্রতিবেদনের দৃশ্য"
                credit="ভিডিও: সংবাদদাতা"
                posterUrl="/media/poster.webp"
            />,
        );

        expect(markup).toContain('preload="none"');
        expect(markup).toContain('poster="/media/poster.webp"');
        expect(markup).toContain('src="/media/report.mp4"');
        expect(markup).toContain('type="video/mp4"');
    });
});

describe('ArticleByline', () => {
    it('renders no markup when no contributors are selected', () => {
        expect(renderToStaticMarkup(<ArticleByline authors={[]} />)).toBe('');
    });

    it('renders contributor names and profile links when present', () => {
        const markup = renderToStaticMarkup(
            <ArticleByline
                authors={[
                    { name: 'Reporter', slug: 'reporter' },
                    { name: 'Agency', slug: null },
                ]}
            />,
        );

        expect(markup).toContain('Reporter');
        expect(markup).toContain('Agency');
        expect(markup).toContain('href="/contributor/reporter"');
    });
});
