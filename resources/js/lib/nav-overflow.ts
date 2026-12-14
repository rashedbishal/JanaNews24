/**
 * How many navigation items fit on one row. When they do not all fit, room is
 * kept for the "more" menu.
 */
export function visibleItemCount(
    widths: readonly number[],
    moreWidth: number,
    gap: number,
    available: number,
): number {
    const total = widths.reduce((sum, width) => sum + width, 0);

    if (total + gap * Math.max(widths.length - 1, 0) <= available) {
        return widths.length;
    }

    let used = moreWidth;
    let count = 0;

    for (const width of widths) {
        if (used + gap + width > available) {
            break;
        }

        used += gap + width;
        count += 1;
    }

    return count;
}
