import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
    ArticleBody,
    type ArticleBodyContent,
} from '@/components/public/article-body';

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
            />,
        );

        expect(markup).toMatchInlineSnapshot(
            `"<div class="article-body"><div><p>ঢাকার <strong>নতুন</strong></p><h2>সংবাদ শিরোনাম</h2><figure class="my-6"><img src="https://news.example/media/cover.webp" alt="সংবাদ সম্মেলন" loading="lazy" class="mx-auto max-h-[42rem] max-w-full object-contain"/><figcaption class="mt-2 text-center text-sm text-muted-foreground">ছবির ক্যাপশন · ছবি: সংবাদদাতা</figcaption></figure><figure class="my-6 space-y-2"><div class="aspect-video overflow-hidden rounded-lg"><iframe src="https://www.youtube-nocookie.com/embed/abc_123" title="ভিডিও ক্যাপশন" loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen="" class="size-full"></iframe></div><figcaption class="text-center text-sm text-muted-foreground">ভিডিও ক্যাপশন</figcaption></figure><aside class="my-4 inline-flex rounded-md border-l-4 border-primary bg-muted px-4 py-3"><span class="mr-1 font-semibold">আরও পড়ুন:</span><a href="/articles/78" rel="noopener">আরও পড়ুন: মেট্রোরেল</a></aside><ol start="2"><li><p>দুই নম্বর</p></li></ol><p><a href="https://outside.example/path" target="_blank" rel="noopener nofollow">External</a></p></div></div>"`,
        );
    });
});
