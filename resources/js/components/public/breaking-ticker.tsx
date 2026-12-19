import { Link } from '@inertiajs/react';
import type { Ref } from 'react';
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
                            className="py-2.5 hover:underline"
                        >
                            {item.headline}
                        </Link>
                        <span
                            aria-hidden="true"
                            className="mx-4 size-1.5 rounded-full bg-white/70"
                        />
                    </li>
                ))}
            </ul>
        </div>
    );
}

function TickerMarquee({ items }: Props) {
    const marquee = useNoticeMarquee(PIXELS_PER_SECOND);

    return (
        <nav aria-label="ব্রেকিং নিউজ" className="bg-flag text-white">
            <div className="flex w-full items-center gap-3 px-4">
                <Link
                    href={breakingRoute()}
                    className="shrink-0 rounded bg-white px-3 py-0.5 text-sm font-bold text-flag"
                >
                    ব্রেকিং
                </Link>
                <div
                    ref={marquee.containerRef}
                    onPointerEnter={marquee.onPointerEnter}
                    onPointerLeave={marquee.onPointerLeave}
                    onPointerDown={marquee.onPointerDown}
                    onPointerMove={marquee.onPointerMove}
                    onPointerUp={marquee.onPointerUp}
                    onPointerCancel={marquee.onPointerCancel}
                    onClickCapture={marquee.onClickCapture}
                    onKeyDown={marquee.onKeyDown}
                    onDragStart={(event) => event.preventDefault()}
                    style={{ touchAction: 'pan-y' }}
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
                            : marquee.dragging
                              ? 'cursor-grabbing overflow-hidden select-none'
                              : 'cursor-grab overflow-hidden'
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
            </div>
        </nav>
    );
}
