import { Link } from '@inertiajs/react';
import { ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useHoverDetails } from '@/hooks/use-hover-details';
import { visibleItemCount } from '@/lib/nav-overflow';
import { cn } from '@/lib/utils';
import type { NavigationItem } from '@/types/public';

function DesktopNavigationItem({
    item,
    className,
}: {
    item: NavigationItem;
    className?: string;
}) {
    const { ref: detailsRef, wrapperProps, onSummaryClick } = useHoverDetails();

    return (
        <li
            {...wrapperProps}
            className={cn('relative flex items-center', className)}
        >
            <Link
                href={item.href}
                className="py-2.5 font-semibold hover:text-primary"
            >
                {item.name}
            </Link>
            {item.children.length > 0 && (
                <details ref={detailsRef} className="group">
                    <summary
                        onClick={onSummaryClick}
                        aria-label={`${item.name} উপবিভাগ`}
                        className="flex min-w-6 cursor-pointer list-none items-center justify-center px-1 py-3 hover:text-primary"
                    >
                        <ChevronDown aria-hidden="true" className="size-4" />
                    </summary>
                    <ul className="absolute top-full left-0 z-20 min-w-48 rounded-md border bg-popover p-2 shadow-lg">
                        {item.children.map((child) => (
                            <li key={child.id}>
                                <Link
                                    href={child.href}
                                    className="block rounded px-3 py-2 text-sm hover:bg-muted"
                                >
                                    {child.name}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </details>
            )}
        </li>
    );
}

function MoreMenu({ items }: { items: NavigationItem[] }) {
    const { ref: detailsRef, wrapperProps, onSummaryClick } = useHoverDetails();

    return (
        <details ref={detailsRef} {...wrapperProps} className="group relative">
            <summary
                onClick={onSummaryClick}
                className="flex cursor-pointer list-none items-center gap-0.5 px-1.5 py-2.5 font-semibold whitespace-nowrap hover:text-primary"
            >
                আরও <ChevronDown aria-hidden="true" className="size-4" />
            </summary>
            <ul className="absolute top-full right-0 z-20 max-h-[70vh] min-w-56 overflow-y-auto rounded-md border bg-popover p-2 shadow-lg">
                {items.map((item) => (
                    <li key={item.id}>
                        <Link
                            href={item.href}
                            className="block rounded px-3 py-2 text-sm font-semibold hover:bg-muted"
                        >
                            {item.name}
                        </Link>
                        {item.children.length > 0 && (
                            <ul>
                                {item.children.map((child) => (
                                    <li key={child.id}>
                                        <Link
                                            href={child.href}
                                            className="block rounded py-2 pr-3 pl-6 text-sm hover:bg-muted"
                                        >
                                            {child.name}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </li>
                ))}
            </ul>
        </details>
    );
}

/** One row of categories; those that do not fit move into a "more" menu. */
export function DesktopNavigation({ items }: { items: NavigationItem[] }) {
    const listRef = useRef<HTMLUListElement>(null);
    // `null` until measured (including on the server): the row is clipped.
    const [count, setCount] = useState<number | null>(null);

    useEffect(() => {
        const list = listRef.current;

        if (!list) {
            return;
        }

        function measure(): void {
            if (!list || list.clientWidth === 0) {
                return;
            }

            // Hidden items stay in the layout out of flow, so keep a width.
            const widths = Array.from(list.children, (child) =>
                Math.ceil(child.getBoundingClientRect().width),
            );
            const moreWidth = widths.pop() ?? 0;
            const style = getComputedStyle(list);

            setCount(
                visibleItemCount(
                    widths,
                    moreWidth,
                    parseFloat(style.columnGap) || 0,
                    list.clientWidth -
                        parseFloat(style.paddingLeft) -
                        parseFloat(style.paddingRight),
                ),
            );
        }

        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(list);
        void document.fonts.ready.then(measure);

        return () => observer.disconnect();
    }, [items]);

    const hidden = 'invisible absolute top-0 left-0';
    const overflow = count === null ? [] : items.slice(count);

    return (
        <ul
            ref={listRef}
            className={cn(
                'relative flex min-w-0 flex-1 items-center gap-x-3.5 px-4 whitespace-nowrap',
                count === null && 'overflow-hidden',
            )}
        >
            {items.map((item, index) => (
                <DesktopNavigationItem
                    item={item}
                    key={item.id}
                    className={cn(count !== null && index >= count && hidden)}
                />
            ))}
            <li className={cn(overflow.length === 0 && hidden)}>
                <MoreMenu items={overflow} />
            </li>
        </ul>
    );
}
