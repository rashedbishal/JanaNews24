import { Head } from '@inertiajs/react';
import type { SeoMetadata } from '@/types/public';

type Props = {
    seo: SeoMetadata;
};

function serializeJsonLd(data: Record<string, unknown>): string {
    return JSON.stringify(data)
        .replace(/</g, '\\u003c')
        .replace(/>/g, '\\u003e')
        .replace(/&/g, '\\u0026');
}

export function SeoHead({ seo }: Props) {
    const fullTitle = `${seo.title} | ${seo.site_name}`;
    const cardType = seo.image ? 'summary_large_image' : 'summary';

    return (
        <Head title={fullTitle}>
            {seo.description !== '' && (
                <meta
                    head-key="description"
                    name="description"
                    content={seo.description}
                />
            )}
            <link head-key="canonical" rel="canonical" href={seo.canonical} />
            <meta head-key="og:type" property="og:type" content={seo.type} />
            <meta head-key="og:title" property="og:title" content={fullTitle} />
            {seo.description !== '' && (
                <meta
                    head-key="og:description"
                    property="og:description"
                    content={seo.description}
                />
            )}
            {seo.image && (
                <meta
                    head-key="og:image"
                    property="og:image"
                    content={seo.image}
                />
            )}
            <meta head-key="og:url" property="og:url" content={seo.canonical} />
            <meta head-key="og:locale" property="og:locale" content="bn_BD" />
            {seo.author && (
                <meta
                    head-key="article:author"
                    property="article:author"
                    content={seo.author}
                />
            )}
            <meta
                head-key="twitter:card"
                name="twitter:card"
                content={cardType}
            />
            <meta
                head-key="twitter:title"
                name="twitter:title"
                content={fullTitle}
            />
            {seo.description !== '' && (
                <meta
                    head-key="twitter:description"
                    name="twitter:description"
                    content={seo.description}
                />
            )}
            {seo.image && (
                <meta
                    head-key="twitter:image"
                    name="twitter:image"
                    content={seo.image}
                />
            )}
            <script
                head-key="json-ld"
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: serializeJsonLd(seo.json_ld),
                }}
            />
        </Head>
    );
}
