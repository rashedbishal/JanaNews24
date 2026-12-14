import { Link } from '@inertiajs/react';
import { Pause, Play } from 'lucide-react';
import { useState, type Ref } from 'react';
import { useNoticeMarquee } from '@/hooks/use-notice-marquee';
import { breaking as breakingRoute } from '@/routes/public';
import type { BreakingTickerItem } from '@/types/public';

const PIXELS_PER_SECOND = 50;

type Props = {
    items: BreakingTickerItem[];
};

export function BreakingTicker({ items }: Props) {
    return items.length === 0 ? null : <TickerMarquee items={items} />;
}

function TickerCopy({
    items,
    duplicate,
    copyRef,
}: {
    items: BreakingTickerItem[];
    /** Repeats only fill the loop, so they stay out of reach of assistive tech. */
    duplicate: boolean;
    copyRef?: Ref<HTMLDivElement>;
}) {
    return (
        <div ref={copyRef} aria-hidden={duplicate || undefined}>
            <ul className="flex w-max items-center text-sm font-semibold whitespace-nowrap">
                {items.map((item) => (
                    <li key={item.id} className="flex items-center">
                        <Link
                            href={item.href}
                            tabIndex={duplicate ? -1 : undefined}
                            className="py-2.5 hover:text-primary"
                        >
                            {item.headline}
                        </Link>
                        <span
                            aria-hidden="true"
                            className="mx-4 size-1.5 rounded-full bg-flag"
                        />
                    </li>
                ))}
            </ul>
        </div>
    );
}

function TickerMarquee({ items }: Props) {
    const [stopped, setStopped] = useState(false);
    const marquee = useNoticeMarquee(stopped ? 0 : PIXELS_PER_SECOND);
    const toggleLabel = stopped ? 'ব্রেকিং নিউজ চালু করুন' : 'ব্রেকিং নিউজ থামান';

    return (
        <nav aria-label="ব্রেকিং নিউজ" className="border-b bg-card">
            <div className="mx-auto flex max-w-7xl items-center gap-3 px-4">
                <Link
                    href={breakingRoute()}
                    className="shrink-0 rounded bg-flag px-3 py-0.5 text-sm font-bold text-white"
                >
                    ব্রেকিং
                </Link>
                <div
                    ref={marquee.containerRef}
                    onPointerEnter={marquee.onPointerEnter}
                    onPointerLeave={marquee.onPointerLeave}
                    onFocusCapture={marquee.onFocusCapture}
                    onBlurCapture={(event) => {
                        marquee.onBlurCapture(event);
                        // Focusing an off-screen link scrolls the clipped box.
                        if (
                            !event.currentTarget.contains(event.relatedTarget)
                        ) {
                            event.currentTarget.scrollLeft = 0;
                        }
                    }}
                    className={`min-w-0 flex-1 [scrollbar-width:none] ${
                        marquee.reducedMotion
                            ? 'overflow-x-auto'
                            : 'overflow-hidden'
                    }`}
                >
                    <div ref={marquee.trackRef} className="flex w-max">
                        {Array.from(
                            {
                                length: marquee.reducedMotion
                                    ? 1
                                    : marquee.copyCount,
                            },
                            (_, index) => (
                                <TickerCopy
                                    key={index}
                                    items={items}
                                    duplicate={index > 0}
                                    copyRef={
                                        index === 0
                                            ? marquee.copyRef
                                            : undefined
                                    }
                                />
                            ),
                        )}
                    </div>
                </div>
                {!marquee.reducedMotion && (
                    <button
                        type="button"
                        aria-label={toggleLabel}
                        title={toggleLabel}
                        onClick={() => setStopped(!stopped)}
                        className="grid size-8 shrink-0 place-items-center rounded text-muted-foreground hover:text-primary"
                    >
                        {stopped ? (
                            <Play aria-hidden="true" className="size-4" />
                        ) : (
                            <Pause aria-hidden="true" className="size-4" />
                        )}
                    </button>
                )}
            </div>
        </nav>
    );
}
