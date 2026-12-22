import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type KeyboardEvent,
    type MouseEvent,
    type ReactNode,
} from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { usePublicFormat } from '@/hooks/use-public-format';

export type LightboxImage = {
    src: string;
    alt: string;
    caption: string | null;
};

type Props = {
    images: LightboxImage[];
    /** `null` keeps the lightbox closed. */
    index: number | null;
    onIndexChange: (index: number | null) => void;
    /** Element that gets focus back when the lightbox closes. */
    returnFocusTo: { current: HTMLElement | null };
};

/** Full-screen viewer: arrows, keyboard, swipe, counter and caption. */
export function ImageLightbox({
    images,
    index,
    onIndexChange,
    returnFocusTo,
}: Props) {
    const { digits } = usePublicFormat();
    const touchStart = useRef<number | null>(null);
    const image = index === null ? null : (images[index] ?? null);

    const move = useCallback(
        (step: number) => {
            if (index === null || images.length < 2) {
                return;
            }

            onIndexChange((index + step + images.length) % images.length);
        },
        [images.length, index, onIndexChange],
    );

    useEffect(() => {
        if (index === null) {
            return;
        }

        function onKeyDown(event: globalThis.KeyboardEvent) {
            if (event.key === 'ArrowLeft') {
                move(-1);
            } else if (event.key === 'ArrowRight') {
                move(1);
            }
        }

        window.addEventListener('keydown', onKeyDown);

        return () => window.removeEventListener('keydown', onKeyDown);
    }, [index, move]);

    const many = images.length > 1;

    return (
        <DialogPrimitive.Root
            open={image !== null}
            onOpenChange={(open) => {
                if (!open) {
                    onIndexChange(null);
                }
            }}
        >
            <DialogPrimitive.Portal>
                <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/95 backdrop-blur-sm data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
                <DialogPrimitive.Content
                    aria-describedby={undefined}
                    className="fixed inset-0 z-50 grid place-items-center p-4 text-white outline-none"
                    onCloseAutoFocus={(event) => {
                        // There is no Dialog.Trigger, so restore focus here.
                        event.preventDefault();
                        returnFocusTo.current?.focus();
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
                            onIndexChange(null);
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
                    {many && (
                        <button
                            type="button"
                            onClick={() => move(-1)}
                            aria-label="আগের ছবি"
                            className="absolute left-2 rounded-full bg-white/10 p-3 hover:bg-white/20 md:left-6"
                        >
                            <ChevronLeft aria-hidden="true" />
                        </button>
                    )}
                    {image && index !== null && (
                        <figure
                            key={index}
                            className="grid max-h-full max-w-full animate-in justify-items-center gap-3 duration-200 fade-in-0 zoom-in-95"
                        >
                            <img
                                src={image.src}
                                alt={image.alt}
                                className="max-h-[78vh] max-w-full rounded-sm object-contain shadow-2xl"
                            />
                            {image.caption && (
                                <figcaption className="max-w-3xl text-center text-sm text-white/80">
                                    {image.caption}
                                </figcaption>
                            )}
                            {many && (
                                <p
                                    aria-live="polite"
                                    className="text-xs text-white/60"
                                >
                                    {digits(index + 1)} /{' '}
                                    {digits(images.length)}
                                </p>
                            )}
                        </figure>
                    )}
                    {many && (
                        <button
                            type="button"
                            onClick={() => move(1)}
                            aria-label="পরের ছবি"
                            className="absolute right-2 rounded-full bg-white/10 p-3 hover:bg-white/20 md:right-6"
                        >
                            <ChevronRight aria-hidden="true" />
                        </button>
                    )}
                </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
    );
}

/** Attributes that make an `<img>` inside a `LightboxScope` open the viewer. */
export const lightboxImageProps = {
    'data-lightbox': '',
    role: 'button',
    tabIndex: 0,
    'aria-label': 'ছবি বড় করে দেখুন',
    className: 'cursor-zoom-in',
} as const;

function largestSource(img: HTMLImageElement): string {
    const candidates = (img.getAttribute('srcset') ?? '')
        .split(',')
        .map((part) => part.trim().split(/\s+/))
        .filter(([url, width]) => url && width?.endsWith('w'))
        .sort((a, b) => parseInt(b[1]) - parseInt(a[1]));

    return candidates[0]?.[0] ?? img.currentSrc ?? img.src;
}

function describe(img: HTMLImageElement): LightboxImage {
    const caption = img.closest('figure')?.querySelector('figcaption');

    return {
        src: largestSource(img),
        alt: img.alt,
        caption: caption?.textContent?.trim() || null,
    };
}

/**
 * Makes every `img[data-lightbox]` inside open in one viewer, in page order.
 * Clicks and Enter/Space are handled once here, so the body renderer only
 * has to mark its images.
 */
export function LightboxScope({
    children,
    className,
}: {
    children: ReactNode;
    className?: string;
}) {
    const scope = useRef<HTMLDivElement>(null);
    const opener = useRef<HTMLElement | null>(null);
    const [images, setImages] = useState<LightboxImage[]>([]);
    const [index, setIndex] = useState<number | null>(null);

    function open(target: EventTarget | null): boolean {
        if (!(target instanceof HTMLImageElement) || !scope.current) {
            return false;
        }

        const all = [
            ...scope.current.querySelectorAll<HTMLImageElement>(
                'img[data-lightbox]',
            ),
        ];
        const position = all.indexOf(target);

        if (position === -1) {
            return false;
        }

        opener.current = target;
        setImages(all.map(describe));
        setIndex(position);

        return true;
    }

    function onClick(event: MouseEvent<HTMLDivElement>) {
        if (open(event.target)) {
            event.preventDefault();
        }
    }

    function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
        if (
            (event.key === 'Enter' || event.key === ' ') &&
            open(event.target)
        ) {
            event.preventDefault();
        }
    }

    return (
        <div
            ref={scope}
            className={className}
            onClick={onClick}
            onKeyDown={onKeyDown}
        >
            {children}
            <ImageLightbox
                images={images}
                index={index}
                onIndexChange={setIndex}
                returnFocusTo={opener}
            />
        </div>
    );
}
