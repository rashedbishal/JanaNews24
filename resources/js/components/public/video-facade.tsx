import { useState } from 'react';
import { Play } from 'lucide-react';

type Props = {
    provider: unknown;
    providerVideoId: unknown;
    title: string;
    caption?: string | null;
    credit?: string | null;
    posterUrl?: string | null;
};

function embedUrl(provider: unknown, providerVideoId: unknown): string | null {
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

export function VideoFacade({
    provider,
    providerVideoId,
    title,
    caption,
    credit,
    posterUrl,
}: Props) {
    const [activated, setActivated] = useState(false);
    const src = embedUrl(provider, providerVideoId);

    if (!src) {
        return null;
    }

    return (
        <figure className="my-6 space-y-2">
            <div className="aspect-video overflow-hidden rounded-lg bg-muted">
                {activated ? (
                    <iframe
                        src={src}
                        title={title}
                        referrerPolicy="strict-origin-when-cross-origin"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                        className="size-full"
                    />
                ) : (
                    <button
                        type="button"
                        onClick={() => setActivated(true)}
                        aria-label={`ভিডিও চালান: ${title}`}
                        className="group relative grid size-full place-items-center text-left"
                    >
                        {posterUrl ? (
                            <img
                                src={posterUrl}
                                alt=""
                                loading="lazy"
                                className="absolute inset-0 size-full object-cover"
                            />
                        ) : (
                            <span className="absolute inset-0 grid place-items-center bg-gradient-to-br from-slate-800 to-slate-950 p-6 text-center text-lg font-semibold text-white">
                                {title}
                            </span>
                        )}
                        <span className="relative grid size-14 place-items-center rounded-full bg-black/70 text-white transition group-hover:scale-105">
                            <Play
                                aria-hidden="true"
                                className="ml-1 size-7 fill-current"
                            />
                        </span>
                    </button>
                )}
            </div>
            {(caption || credit) && (
                <figcaption className="text-center text-sm text-muted-foreground">
                    {caption}
                    {caption && credit ? ' · ' : ''}
                    {credit}
                </figcaption>
            )}
        </figure>
    );
}
