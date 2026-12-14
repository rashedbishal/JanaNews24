import { Link } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { breaking as breakingRoute } from '@/routes/public';
import type { BreakingTickerItem } from '@/types/public';

type Props = {
    items: BreakingTickerItem[];
};

export function BreakingTicker({ items }: Props) {
    const listRef = useRef<HTMLUListElement>(null);
    const [hasMore, setHasMore] = useState(false);

    // Fade the right edge only while headlines are out of view there.
    useEffect(() => {
        const list = listRef.current;

        if (!list) {
            return;
        }

        const update = (): void =>
            setHasMore(
                list.scrollLeft + list.clientWidth < list.scrollWidth - 1,
            );
        const observer = new ResizeObserver(update);
        observer.observe(list);
        list.addEventListener('scroll', update, { passive: true });
        update();

        return () => {
            observer.disconnect();
            list.removeEventListener('scroll', update);
        };
    }, [items]);

    if (items.length === 0) {
        return null;
    }

    return (
        <nav aria-label="ব্রেকিং নিউজ" className="border-b bg-card">
            <div className="mx-auto flex max-w-7xl items-center gap-4 px-4">
                <Link
                    href={breakingRoute()}
                    className="shrink-0 rounded bg-flag px-3 py-0.5 text-sm font-bold text-white"
                >
                    ব্রেকিং
                </Link>
                <ul
                    ref={listRef}
                    className={cn(
                        'flex min-w-0 flex-1 items-center gap-6 overflow-x-auto py-2.5 text-sm font-semibold',
                        hasMore &&
                            '[mask-image:linear-gradient(to_right,black_calc(100%-3rem),transparent)]',
                    )}
                >
                    {items.map((item) => (
                        <li key={item.id} className="shrink-0">
                            <Link
                                href={item.href}
                                className="hover:text-primary"
                            >
                                {item.headline}
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        </nav>
    );
}
