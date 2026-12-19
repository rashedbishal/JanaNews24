import { useRef, useState } from 'react';
import { Link } from '@inertiajs/react';
import { ImageLightbox } from '@/components/public/image-lightbox';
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
    const openerRef = useRef<HTMLElement | null>(null);
    const lightboxImages = gallery.items.map((image) => ({
        src: image.url,
        alt: image.alt ?? '',
        caption:
            [image.caption, image.credit].filter(Boolean).join(' · ') || null,
    }));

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
            <ImageLightbox
                images={lightboxImages}
                index={activeIndex}
                onIndexChange={setActiveIndex}
                returnFocusTo={openerRef}
            />
        </>
    );
}
