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
        expect(markup).toContain('rel="noopener noreferrer nofollow"');
        expect(markup).not.toContain('must not render');
    });

    it('renders formatted text structures and keeps non-HTTP links in the current tab', () => {
        const content: ArticleBodyContent = {
            type: 'doc',
            content: [
                {
                    type: 'heading',
                    attrs: { level: 2 },
                    content: [{ type: 'text', text: 'শিরোনাম' }],
                },
                {
                    type: 'bulletList',
                    content: [
                        {
                            type: 'listItem',
                            content: [
                                {
                                    type: 'paragraph',
                                    content: [
                                        { type: 'text', text: 'তালিকার লেখা' },
                                    ],
                                },
                            ],
                        },
                    ],
                },
                {
                    type: 'orderedList',
                    attrs: { start: 3 },
                    content: [
                        {
                            type: 'listItem',
                            content: [
                                {
                                    type: 'paragraph',
                                    content: [
                                        { type: 'text', text: 'ক্রমযুক্ত লেখা' },
                                    ],
                                },
                            ],
                        },
                    ],
                },
                {
                    type: 'blockquote',
                    content: [
                        {
                            type: 'paragraph',
                            content: [{ type: 'text', text: 'উদ্ধৃতি' }],
                        },
                    ],
                },
                {
                    type: 'paragraph',
                    content: [
                        {
                            type: 'text',
                            text: 'ইমেইল',
                            marks: [
                                {
                                    type: 'link',
                                    attrs: { href: 'mailto:desk@example.com' },
                                },
                            ],
                        },
                    ],
                },
                {
                    type: 'paragraph',
                    content: [
                        {
                            type: 'text',
                            text: 'স্থানীয় পৃষ্ঠা',
                            marks: [
                                {
                                    type: 'link',
                                    attrs: { href: '/about' },
                                },
                            ],
                        },
                    ],
                },
            ],
        };
        const markup = renderToStaticMarkup(<ArticleBody content={content} />);

        expect(markup).toContain('<h2>শিরোনাম</h2>');
        expect(markup).toContain('<ul><li>');
        expect(markup).toContain('<ol start="3"><li>');
        expect(markup).toContain('<blockquote>');
        expect(markup).toContain('<a href="mailto:desk@example.com">ইমেইল</a>');
        expect(markup).toContain('<a href="/about">স্থানীয় পৃষ্ঠা</a>');
        expect(markup).not.toContain('target="_blank"');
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
