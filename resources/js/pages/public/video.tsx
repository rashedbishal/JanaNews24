import { usePublicFormat } from '@/hooks/use-public-format';
import { PublicPagination } from '@/components/public/pagination';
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
    const { formatDateTime } = usePublicFormat();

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
                    <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                        {articles.data.map((article) => (
                            <article
                                key={article.id}
                                className="space-y-2 border-b pb-5 [&_figcaption]:text-left [&_figcaption]:text-xs [&_figure]:my-0"
                            >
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
                                {article.category && (
                                    <p className="text-sm font-bold text-kicker">
                                        {article.category.name}
                                    </p>
                                )}
                                <h2 className="text-lg leading-snug font-bold">
                                    <Link
                                        href={articleRoute({
                                            id: article.id,
                                            slug: article.slug,
                                        })}
                                        className="hover:text-primary"
                                    >
                                        {article.title}
                                    </Link>
                                </h2>
                                {article.summary && (
                                    <p className="line-clamp-2 text-sm text-muted-foreground">
                                        {article.summary}
                                    </p>
                                )}
                                {article.published_at && (
                                    <time
                                        dateTime={article.published_at}
                                        className="block text-xs text-muted-foreground"
                                    >
                                        {formatDateTime(article.published_at)}
                                    </time>
                                )}
                            </article>
                        ))}
                    </div>
                )}
                {articles.last_page > 1 && (
                    <PublicPagination
                        links={articles.links}
                        label="ভিডিও সংবাদ পৃষ্ঠা"
                    />
                )}
            </main>
        </>
    );
}
