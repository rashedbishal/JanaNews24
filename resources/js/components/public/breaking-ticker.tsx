import { Link } from '@inertiajs/react';
import { breaking as breakingRoute } from '@/routes/public';
import type { BreakingTickerItem } from '@/types/public';

type Props = {
    items: BreakingTickerItem[];
};

export function BreakingTicker({ items }: Props) {
    if (items.length === 0) {
        return null;
    }

    return (
        <nav
            aria-label="ব্রেকিং নিউজ"
            className="border-t bg-destructive text-destructive-foreground"
        >
            <div className="mx-auto flex max-w-7xl items-stretch gap-4 px-4">
                <Link
                    href={breakingRoute()}
                    className="shrink-0 py-3 font-bold"
                >
                    ব্রেকিং
                </Link>
                <ul className="flex min-w-0 flex-1 items-center gap-6 overflow-x-auto py-3 text-sm">
                    {items.map((item) => (
                        <li key={item.id} className="shrink-0">
                            <Link href={item.href} className="hover:underline">
                                {item.headline}
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        </nav>
    );
}
