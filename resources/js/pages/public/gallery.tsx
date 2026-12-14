import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from '@inertiajs/react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { SeoHead } from '@/components/public/seo-head';
import { photos } from '@/routes/public';
import type { SeoMetadata } from '@/types/public';

type GalleryImage = {
    id: number;
    url: string;
    alt: string | null;
    caption: string | null;
    credit: string | null;
};

type Props = {
    seo: SeoMetadata;
    gallery: {
        id: number;
        title: string;
        slug: string;
        description: string | null;
        cover_url: string | null;
        published_at: string | null;
        items: GalleryImage[];
    };
};

export default function PublicGallery({ seo, gallery }: Props) {
    const [activeIndex, setActiveIndex] = useState<number | null>(null);
    const touchStart = useRef<number | null>(null);
    const openerRef = useRef<HTMLButtonElement | null>(null);
    const activeImage =
        activeIndex === null ? null : (gallery.items[activeIndex] ?? null);

    const move = useCallback(
        (step: number) => {
            setActiveIndex((index) => {
                if (index === null || gallery.items.length === 0) {
                    return index;
                }

                return (
                    (index + step + gallery.items.length) % gallery.items.length
                );
            });
        },
        [gallery.items.length],
    );

    useEffect(() => {
        if (activeIndex === null) {
            return;
        }

        function onKeyDown(event: KeyboardEvent) {
            if (event.key === 'ArrowLeft') {
                move(-1);
            } else if (event.key === 'ArrowRight') {
                move(1);
            }
        }

        window.addEventListener('keydown', onKeyDown);

        return () => window.removeEventListener('keydown', onKeyDown);
    }, [activeIndex, move]);

    return (
        <>
            <SeoHead seo={seo} />
            <main className="mx-auto max-w-7xl space-y-8 px-4 py-8">
                <header className="space-y-3 border-b pb-5">
                    <p className="text-sm text-muted-foreground">
                        <Link href={photos()} className="hover:underline">
                            ছবির গ্যালারি
                        </Link>
                    </p>
                    <h1 className="text-3xl font-bold md:text-4xl">
                        {gallery.title}
                    </h1>
                    {gallery.description && (
                        <p className="max-w-3xl leading-relaxed text-muted-foreground">
                            {gallery.description}
                        </p>
                    )}
                </header>
                {gallery.items.length === 0 ? (
                    <p className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
                        এই গ্যালারিতে কোনো ছবি নেই।
                    </p>
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {gallery.items.map((image, index) => (
                            <figure
                                key={image.id}
                                className="overflow-hidden rounded-lg border"
                            >
                                <button
                                    type="button"
                                    onClick={(event) => {
                                        openerRef.current = event.currentTarget;
                                        setActiveIndex(index);
                                    }}
                                    aria-label={`${index + 1} নম্বর ছবি বড় করে দেখুন`}
                                    className="block w-full"
                                >
                                    <img
                                        src={image.url}
                                        alt={image.alt ?? ''}
                                        loading="lazy"
                                        className="aspect-[4/3] w-full object-cover transition hover:scale-[1.02]"
                                    />
                                </button>
                                {(image.caption || image.credit) && (
                                    <figcaption className="p-3 text-sm text-muted-foreground">
                                        {image.caption}
                                        {image.caption && image.credit
                                            ? ' · '
                                            : ''}
                                        {image.credit}
                                    </figcaption>
                                )}
                            </figure>
                        ))}
                    </div>
                )}
            </main>
            <DialogPrimitive.Root
                open={activeImage !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setActiveIndex(null);
                    }
                }}
            >
                <DialogPrimitive.Portal>
                    <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/95" />
                    <DialogPrimitive.Content
                        aria-describedby={undefined}
                        className="fixed inset-0 z-50 grid place-items-center p-4 text-white outline-none"
                        onCloseAutoFocus={(event) => {
                            // There is no Dialog.Trigger, so restore focus here.
                            event.preventDefault();
                            openerRef.current?.focus();
                        }}
                        onTouchStart={(event) => {
                            touchStart.current =
                                event.changedTouches[0]?.clientX ?? null;
                        }}
                        onTouchEnd={(event) => {
                            const start = touchStart.current;
                            const end = event.changedTouches[0]?.clientX;
                            touchStart.current = null;

                            if (
                                start !== null &&
                                end !== undefined &&
                                Math.abs(end - start) > 40
                            ) {
                                move(end < start ? 1 : -1);
                            }
                        }}
                        onClick={(event) => {
                            if (event.target === event.currentTarget) {
                                setActiveIndex(null);
                            }
                        }}
                    >
                        <DialogPrimitive.Title className="sr-only">
                            ছবির পূর্ণ দৃশ্য
                        </DialogPrimitive.Title>
                        <DialogPrimitive.Close
                            aria-label="বন্ধ করুন"
                            className="absolute top-4 right-4 rounded-full bg-white/10 p-3 hover:bg-white/20"
                        >
                            <X aria-hidden="true" />
                        </DialogPrimitive.Close>
                        <button
                            type="button"
                            onClick={() => move(-1)}
                            aria-label="আগের ছবি"
                            className="absolute left-2 rounded-full bg-white/10 p-3 hover:bg-white/20 md:left-6"
                        >
                            <ChevronLeft aria-hidden="true" />
                        </button>
                        {activeImage && activeIndex !== null && (
                            <figure className="grid max-h-full max-w-full justify-items-center gap-3">
                                <img
                                    src={activeImage.url}
                                    alt={activeImage.alt ?? ''}
                                    className="max-h-[78vh] max-w-full object-contain"
                                />
                                {(activeImage.caption ||
                                    activeImage.credit) && (
                                    <figcaption className="text-center text-sm text-white/80">
                                        {activeImage.caption}
                                        {activeImage.caption &&
                                        activeImage.credit
                                            ? ' · '
                                            : ''}
                                        {activeImage.credit}
                                    </figcaption>
                                )}
                                <p
                                    aria-live="polite"
                                    className="text-xs text-white/60"
                                >
                                    {activeIndex + 1} / {gallery.items.length}
                                </p>
                            </figure>
                        )}
                        <button
                            type="button"
                            onClick={() => move(1)}
                            aria-label="পরের ছবি"
                            className="absolute right-2 rounded-full bg-white/10 p-3 hover:bg-white/20 md:right-6"
                        >
                            <ChevronRight aria-hidden="true" />
                        </button>
                    </DialogPrimitive.Content>
                </DialogPrimitive.Portal>
            </DialogPrimitive.Root>
        </>
    );
}
