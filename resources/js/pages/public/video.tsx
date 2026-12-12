import { Link } from '@inertiajs/react';
import { SeoHead } from '@/components/public/seo-head';
import { SelfHostedVideo } from '@/components/public/self-hosted-video';
import { VideoFacade } from '@/components/public/video-facade';
import { show as articleRoute } from '@/routes/public/articles';
import type { SeoMetadata } from '@/types/public';

type Video = {
    kind: 'external' | 'self-hosted';
    id: number;
    title: string;
    caption: string | null;
    credit: string | null;
    poster_url: string | null;
} & (
    | {
          kind: 'external';
          provider: 'youtube' | 'facebook';
          provider_video_id: string;
      }
    | {
          kind: 'self-hosted';
          url: string;
          mime_type: string;
      }
);

type VideoArticle = {
    id: number;
    title: string;
    slug: string;
    summary: string | null;
    published_at: string | null;
    videos: Video[];
    category: { name: string; slug: string | null } | null;
};

type Props = {
    seo: SeoMetadata;
    title: string;
    articles: {
        data: VideoArticle[];
        links: { url: string | null; label: string; active: boolean }[];
        last_page: number;
    };
};

export default function PublicVideos({ seo, title, articles }: Props) {
    return (
        <>
            <SeoHead seo={seo} />
            <main className="mx-auto max-w-7xl space-y-8 px-4 py-8">
                <header className="space-y-2 border-b pb-5">
                    <h1 className="text-3xl font-bold md:text-4xl">{title}</h1>
                    <p className="text-muted-foreground">
                        প্রকাশিত সংবাদ ও ভিডিও প্রতিবেদন।
                    </p>
                </header>
                {articles.data.length === 0 ? (
                    <p className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
                        কোনো ভিডিও সংবাদ পাওয়া যায়নি।
                    </p>
                ) : (
                    <div className="grid gap-8 md:grid-cols-2">
                        {articles.data.map((article) => (
                            <article
                                key={article.id}
                                className="space-y-4 rounded-lg border p-4"
                            >
                                <h2 className="text-xl font-semibold">
                                    <Link
                                        href={articleRoute({
                                            id: article.id,
                                            slug: article.slug,
                                        })}
                                        className="hover:text-primary hover:underline"
                                    >
                                        {article.title}
                                    </Link>
                                </h2>
                                {article.summary && (
                                    <p className="text-sm text-muted-foreground">
                                        {article.summary}
                                    </p>
                                )}
                                {article.videos.length > 0 ? (
                                    article.videos.map((video) =>
                                        video.kind === 'external' ? (
                                            <VideoFacade
                                                key={`external-${video.id}`}
                                                provider={video.provider}
                                                providerVideoId={
                                                    video.provider_video_id
                                                }
                                                title={video.title}
                                                caption={video.caption}
                                                credit={video.credit}
                                                posterUrl={video.poster_url}
                                            />
                                        ) : (
                                            <SelfHostedVideo
                                                key={`self-hosted-${video.id}`}
                                                src={video.url}
                                                mimeType={video.mime_type}
                                                title={video.title}
                                                caption={video.caption}
                                                credit={video.credit}
                                                posterUrl={video.poster_url}
                                            />
                                        ),
                                    )
                                ) : (
                                    <p className="rounded-md bg-muted p-4 text-sm">
                                        এই ভিডিও-সম্পর্কিত সংবাদে এমবেড করা ভিডিও
                                        নেই।
                                    </p>
                                )}
                            </article>
                        ))}
                    </div>
                )}
                {articles.last_page > 1 && (
                    <nav
                        aria-label="ভিডিও সংবাদ পৃষ্ঠা"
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
                                    {link.label
                                        .replace('Previous', 'আগের')
                                        .replace('Next', 'পরের')
                                        .replaceAll('&laquo;', '')
                                        .replaceAll('&raquo;', '')
                                        .trim()}
                                </Link>
                            ) : null,
                        )}
                    </nav>
                )}
            </main>
        </>
    );
}
