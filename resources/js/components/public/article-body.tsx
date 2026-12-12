import { Fragment, type ReactNode } from 'react';

type ArticleMark = {
    type: string;
    attrs?: Record<string, unknown>;
};

export type ArticleBodyContent = {
    type: string;
    text?: string;
    attrs?: Record<string, unknown>;
    content?: ArticleBodyContent[];
    marks?: ArticleMark[];
};

type Props = {
    content: ArticleBodyContent;
    whitelistedLinkDomains?: string[];
    getArticleHref?: (articleId: number) => string;
};

function isSafeLink(value: string): boolean {
    const url = value.trim();
    const hasControlCharacters = url.split('').some((character) => {
        const code = character.charCodeAt(0);

        return code <= 0x20 || code === 0x7f;
    });

    if (url === '' || hasControlCharacters) {
        return false;
    }

    if (url.startsWith('/') && !url.startsWith('//')) {
        return true;
    }

    try {
        return ['http:', 'https:', 'mailto:'].includes(new URL(url).protocol);
    } catch {
        return false;
    }
}

function isWhitelisted(
    hostname: string,
    whitelistedDomains: string[],
): boolean {
    const host = hostname.toLowerCase();

    return whitelistedDomains.some((domain) => {
        const allowed = domain.toLowerCase().replace(/^\.+|\.+$/g, '');

        return host === allowed || host.endsWith(`.${allowed}`);
    });
}

function isExternalLink(href: string): boolean {
    try {
        return ['http:', 'https:'].includes(new URL(href).protocol);
    } catch {
        return false;
    }
}

function isSafeImageSource(value: string): boolean {
    if (value.startsWith('/') && !value.startsWith('//')) {
        return true;
    }

    try {
        return ['http:', 'https:'].includes(new URL(value).protocol);
    } catch {
        return false;
    }
}

function safeVideoUrl(
    provider: unknown,
    providerVideoId: unknown,
): string | null {
    if (
        typeof providerVideoId !== 'string' ||
        !/^[A-Za-z0-9_-]{3,100}$/.test(providerVideoId)
    ) {
        return null;
    }

    if (provider === 'youtube') {
        return `https://www.youtube-nocookie.com/embed/${providerVideoId}`;
    }

    if (provider === 'facebook') {
        const canonicalUrl = `https://www.facebook.com/watch/?v=${providerVideoId}`;

        return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(canonicalUrl)}&show_text=false`;
    }

    return null;
}

function renderMark(
    child: ReactNode,
    mark: ArticleMark,
    index: number,
    whitelistedDomains: string[],
): ReactNode {
    if (mark.type === 'bold') {
        return <strong key={`bold-${index}`}>{child}</strong>;
    }

    if (mark.type === 'italic') {
        return <em key={`italic-${index}`}>{child}</em>;
    }

    if (mark.type !== 'link') {
        return child;
    }

    const href = mark.attrs?.href;

    if (typeof href !== 'string' || !isSafeLink(href)) {
        return child;
    }

    const external = isExternalLink(href);
    let whitelisted = false;

    if (external) {
        try {
            whitelisted = isWhitelisted(
                new URL(href).hostname,
                whitelistedDomains,
            );
        } catch {
            whitelisted = false;
        }
    }

    return (
        <a
            key={`link-${index}`}
            href={href}
            target="_blank"
            rel={`noopener${external && !whitelisted ? ' nofollow' : ''}`}
        >
            {child}
        </a>
    );
}

function renderNode(
    node: ArticleBodyContent,
    key: string,
    whitelistedDomains: string[],
    getArticleHref?: (articleId: number) => string,
): ReactNode {
    const attrs = node.attrs ?? {};
    const children = node.content?.map((child, index) =>
        renderNode(
            child,
            `${key}-${index}`,
            whitelistedDomains,
            getArticleHref,
        ),
    );

    if (node.type === 'text') {
        let output: ReactNode = node.text ?? '';

        for (const [index, mark] of (node.marks ?? []).entries()) {
            output = renderMark(output, mark, index, whitelistedDomains);
        }

        return <Fragment key={key}>{output}</Fragment>;
    }

    switch (node.type) {
        case 'doc':
            return <div key={key}>{children}</div>;
        case 'paragraph':
            return <p key={key}>{children}</p>;
        case 'heading': {
            const level = attrs.level;
            const headingChildren = children;

            if (level === 2) {
                return <h2 key={key}>{headingChildren}</h2>;
            }

            if (level === 3) {
                return <h3 key={key}>{headingChildren}</h3>;
            }

            if (level === 4) {
                return <h4 key={key}>{headingChildren}</h4>;
            }

            return null;
        }
        case 'bulletList':
            return <ul key={key}>{children}</ul>;
        case 'orderedList':
            return (
                <ol
                    key={key}
                    start={
                        typeof attrs.start === 'number'
                            ? attrs.start
                            : undefined
                    }
                >
                    {children}
                </ol>
            );
        case 'listItem':
            return <li key={key}>{children}</li>;
        case 'blockquote':
            return <blockquote key={key}>{children}</blockquote>;
        case 'hardBreak':
            return <br key={key} />;
        case 'image': {
            const src = attrs.src;

            if (typeof src !== 'string' || !isSafeImageSource(src)) {
                return null;
            }

            const alt = typeof attrs.alt === 'string' ? attrs.alt : '';
            const caption =
                typeof attrs.caption === 'string' ? attrs.caption : null;
            const credit =
                typeof attrs.credit === 'string' ? attrs.credit : null;

            return (
                <figure key={key} className="my-6">
                    <img
                        src={src}
                        alt={alt}
                        loading="lazy"
                        className="mx-auto max-h-[42rem] max-w-full object-contain"
                    />
                    {(caption || credit) && (
                        <figcaption className="mt-2 text-center text-sm text-muted-foreground">
                            {caption}
                            {caption && credit ? ' · ' : ''}
                            {credit}
                        </figcaption>
                    )}
                </figure>
            );
        }
        case 'videoEmbed': {
            const src = safeVideoUrl(attrs.provider, attrs.providerVideoId);

            if (!src) {
                return null;
            }

            const caption =
                typeof attrs.caption === 'string' ? attrs.caption : 'ভিডিও';

            return (
                <figure key={key} className="my-6 space-y-2">
                    <div className="aspect-video overflow-hidden rounded-lg">
                        <iframe
                            src={src}
                            title={caption}
                            loading="lazy"
                            referrerPolicy="strict-origin-when-cross-origin"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                            allowFullScreen
                            className="size-full"
                        />
                    </div>
                    {caption !== 'ভিডিও' && (
                        <figcaption className="text-center text-sm text-muted-foreground">
                            {caption}
                        </figcaption>
                    )}
                </figure>
            );
        }
        case 'relatedLink': {
            const articleId = attrs.articleId;
            const title = attrs.title;

            if (
                typeof articleId !== 'number' ||
                !Number.isInteger(articleId) ||
                articleId < 1 ||
                typeof title !== 'string'
            ) {
                return null;
            }

            const href = getArticleHref?.(articleId);

            return (
                <aside
                    key={key}
                    className="my-4 inline-flex rounded-md border-l-4 border-primary bg-muted px-4 py-3"
                >
                    <span className="mr-1 font-semibold">আরও পড়ুন:</span>
                    {href && isSafeLink(href) ? (
                        <a href={href} rel="noopener">
                            {title}
                        </a>
                    ) : (
                        <span>{title}</span>
                    )}
                </aside>
            );
        }
        default:
            return null;
    }
}

export function ArticleBody({
    content,
    whitelistedLinkDomains = [],
    getArticleHref,
}: Props) {
    if (content.type !== 'doc') {
        return null;
    }

    return (
        <div className="article-body">
            {renderNode(
                content,
                'article',
                whitelistedLinkDomains,
                getArticleHref,
            )}
        </div>
    );
}
