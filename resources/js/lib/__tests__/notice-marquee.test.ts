import { describe, expect, it } from 'vitest';
import {
    getNoticeCopyCount,
    normalizeNoticeOffset,
    shouldPauseNoticeMarquee,
    type NoticeMarqueePauseState,
} from '@/lib/notice-marquee';

const activeState: NoticeMarqueePauseState = {
    hovered: false,
    dragging: false,
    focused: false,
    userPaused: false,
    pageVisible: true,
    inViewport: true,
    reducedMotion: false,
    touchReleasePaused: false,
};

describe('notice strip marquee helpers', () => {
    it('repeats content enough to fill the viewport and a second viewport', () => {
        const copies = getNoticeCopyCount(1000, 150);

        expect(copies).toBe(14);
        expect(copies * 150).toBeGreaterThanOrEqual(2000);
        expect(getNoticeCopyCount(800, 1400)).toBe(2);
        expect(getNoticeCopyCount(800, 0)).toBe(2);
    });

    it('normalizes forward and reverse drag offsets within one copy', () => {
        expect(normalizeNoticeOffset(250, 100)).toBe(50);
        expect(normalizeNoticeOffset(-10, 100)).toBe(90);
        expect(normalizeNoticeOffset(10, 0)).toBe(0);
    });

    it('pauses for interaction, reduced motion, hidden tabs and offscreen strips', () => {
        expect(shouldPauseNoticeMarquee(activeState)).toBe(false);

        for (const reason of [
            'hovered',
            'dragging',
            'focused',
            'userPaused',
            'reducedMotion',
            'touchReleasePaused',
        ] as const) {
            expect(
                shouldPauseNoticeMarquee({ ...activeState, [reason]: true }),
            ).toBe(true);
        }

        expect(
            shouldPauseNoticeMarquee({ ...activeState, pageVisible: false }),
        ).toBe(true);
        expect(
            shouldPauseNoticeMarquee({ ...activeState, inViewport: false }),
        ).toBe(true);
    });
});
