import { useEffect, useRef } from 'react';
import { usePage } from '@inertiajs/react';
import { X } from 'lucide-react';
import type { AdCreative } from '@/types/public';
import type { PageProps } from '@/types/ui';

declare global {
    interface Window {
        adsbygoogle?: { push: (unit: Record<string, never>) => void };
    }
}

let adsenseScript: Promise<void> | null = null;

function loadAdsense(publisherId: string): Promise<void> {
    if (adsenseScript) {
        return adsenseScript;
    }

    adsenseScript = new Promise((resolve, reject) => {
        const existing = document.querySelector<HTMLScriptElement>(
            'script[data-jananews-adsense]',
        );

        if (existing) {
            if (window.adsbygoogle) {
                resolve();
            } else {
                existing.addEventListener('load', () => resolve(), {
                    once: true,
                });
                existing.addEventListener(
                    'error',
                    () =>
                        reject(new Error('Ad network script failed to load.')),
                    { once: true },
                );
            }

            return;
        }

        const script = document.createElement('script');
        script.async = true;
        script.crossOrigin = 'anonymous';
        script.dataset.jananewsAdsense = 'true';
        script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(publisherId)}`;
        script.onload = () => resolve();
        script.onerror = () =>
            reject(new Error('Ad network script failed to load.'));
        document.head.append(script);
    });

    return adsenseScript;
}

function NetworkUnit({ ad }: { ad: AdCreative }) {
    const ref = useRef<HTMLModElement>(null);

    useEffect(() => {
        const publisherId = ad.network?.publisher_id;
        if (
            ad.network?.provider !== 'google_adsense' ||
            !publisherId ||
            !ad.network.slot_code
        ) {
            return;
        }

        void loadAdsense(publisherId)
            .then(() => {
                if (ref.current && window.adsbygoogle) {
                    window.adsbygoogle.push({});
                }
            })
            .catch((error: unknown) => {
                console.error(
                    'Could not load advertising network unit.',
                    error,
                );
            });
    }, [ad.network]);

    if (
        ad.network?.provider !== 'google_adsense' ||
        !ad.network.publisher_id ||
        !ad.network.slot_code
    ) {
        return null;
    }

    return (
        <ins
            ref={ref}
            className="adsbygoogle block"
            style={{ width: '100%', height: ad.height }}
            data-ad-client={ad.network.publisher_id}
            data-ad-slot={ad.network.slot_code}
            data-ad-format="auto"
            data-full-width-responsive="true"
        />
    );
}

function AdCreativeView({ ad }: { ad: AdCreative }) {
    if (ad.type === 'image_banner' && ad.image_url && ad.target_url) {
        return (
            <a
                href={ad.target_url}
                rel="sponsored noopener"
                target="_blank"
                className="block"
            >
                <picture>
                    {ad.mobile_image_url && (
                        <source
                            media="(max-width: 639px)"
                            srcSet={ad.mobile_image_url}
                            width={ad.mobile_width ?? undefined}
                            height={ad.mobile_height ?? undefined}
                        />
                    )}
                    <img
                        src={ad.image_url}
                        alt={ad.title}
                        width={ad.width}
                        height={ad.height}
                        className="mx-auto h-auto max-w-full object-contain"
                        // A picture of the wrong shape (a small square in a wide
                        // banner slot) must not grow taller than the slot allows.
                        style={{
                            maxHeight: Math.max(
                                ad.height,
                                ad.mobile_height ?? 0,
                            ),
                        }}
                        loading="lazy"
                    />
                </picture>
            </a>
        );
    }

    if (ad.type === 'html_code' && ad.html_code) {
        return (
            <iframe
                title={ad.title}
                srcDoc={ad.html_code}
                sandbox=""
                referrerPolicy="no-referrer"
                width={ad.width}
                height={ad.height}
                className="mx-auto max-w-full border-0"
                loading="lazy"
            />
        );
    }

    if (ad.type === 'network_unit' && ad.network) {
        return <NetworkUnit ad={ad} />;
    }

    return null;
}

type AdSlotProps = {
    placementKey: string;
    /** Shows a close button on the sticky slot when provided. */
    onClose?: () => void;
    /** Moves the sticky slot to the screen edge while the bar below is hidden. */
    lowered?: boolean;
};

export function AdSlot({ placementKey, onClose, lowered }: AdSlotProps) {
    const { adPlacements = {} } = usePage<PageProps>().props;
    const ads = adPlacements[placementKey];

    if (!ads?.length) {
        return null;
    }

    const creatives = ads.map((ad) => (
        <div
            key={ad.id}
            className="mx-auto flex w-full flex-col items-center justify-start"
            style={{
                maxWidth: ad.width,
                // Image banners scale down and reserve their own height.
                minHeight:
                    ad.type === 'image_banner' ? undefined : ad.height + 24,
            }}
        >
            <span className="mb-1 text-xs text-muted-foreground">বিজ্ঞাপন</span>
            <AdCreativeView ad={ad} />
        </div>
    ));

    if (placementKey !== 'mobile_sticky_bottom') {
        return (
            <aside
                aria-label="বিজ্ঞাপন"
                // Size containment: a creative wider than the screen (a picture
                // that fails to load keeps its full width) must not widen the page.
                className="my-5 w-full space-y-3 overflow-hidden text-center [contain:inline-size]"
            >
                {creatives}
            </aside>
        );
    }

    return (
        <aside
            aria-label="বিজ্ঞাপন"
            className={`fixed inset-x-0 z-40 w-full border-t bg-background/95 text-center shadow-lg transition-[bottom] motion-reduce:transition-none md:hidden ${
                lowered ? 'bottom-0' : 'bottom-14'
            }`}
        >
            {onClose && (
                // Sits above the ad, so it never covers the creative.
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="বিজ্ঞাপন বন্ধ করুন"
                    className="absolute right-0 bottom-full grid size-11 place-items-center rounded-tl-lg border border-r-0 border-b-0 bg-background text-foreground"
                >
                    <X aria-hidden="true" className="size-5" />
                </button>
            )}
            <div className="space-y-1 overflow-hidden p-2">{creatives}</div>
        </aside>
    );
}
