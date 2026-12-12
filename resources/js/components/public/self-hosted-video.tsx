type Props = {
    src: string;
    mimeType: string;
    title: string;
    caption: string | null;
    credit: string | null;
    posterUrl: string | null;
};

export function SelfHostedVideo({
    src,
    mimeType,
    title,
    caption,
    credit,
    posterUrl,
}: Props) {
    return (
        <figure className="my-6 space-y-2">
            <video
                controls
                preload="none"
                poster={posterUrl ?? undefined}
                aria-label={title}
                className="aspect-video w-full rounded-lg bg-black"
            >
                <source src={src} type={mimeType} />
                আপনার ব্রাউজার ভিডিও চালাতে পারছে না।
            </video>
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
