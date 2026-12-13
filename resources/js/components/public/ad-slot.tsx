import { useEffect, useRef } from 'react';
import { usePage } from '@inertiajs/react';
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
                <img
                    src={ad.image_url}
                    alt={ad.title}
                    width={ad.width}
                    height={ad.height}
                    className="mx-auto h-auto max-w-full object-contain"
                    loading="lazy"
                />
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

export function AdSlot({ placementKey }: { placementKey: string }) {
    const { adPlacements = {} } = usePage<PageProps>().props;
    const ads = adPlacements[placementKey];

    if (!ads?.length) {
        return null;
    }

    return (
        <aside
            aria-label="বিজ্ঞাপন"
            className={
                placementKey === 'mobile_sticky_bottom'
                    ? 'fixed inset-x-0 bottom-14 z-40 w-full space-y-1 overflow-hidden border-t bg-background/95 p-2 text-center shadow-lg md:hidden'
                    : 'my-5 w-full space-y-3 overflow-hidden text-center'
            }
        >
            {ads.map((ad) => (
                <div
                    key={ad.id}
                    className="mx-auto flex w-full flex-col items-center justify-start"
                    style={{
                        maxWidth: ad.width,
                        minHeight: ad.height + 24,
                    }}
                >
                    <span className="mb-1 text-xs text-muted-foreground">
                        বিজ্ঞাপন
                    </span>
                    <AdCreativeView ad={ad} />
                </div>
            ))}
        </aside>
    );
}
