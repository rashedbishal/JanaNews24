export type NoticeMarqueePauseState = {
    hovered: boolean;
    dragging: boolean;
    focused: boolean;
    userPaused: boolean;
    pageVisible: boolean;
    inViewport: boolean;
    reducedMotion: boolean;
    touchReleasePaused: boolean;
};

export function getNoticeCopyCount(
    containerWidth: number,
    contentWidth: number,
): number {
    if (containerWidth <= 0 || contentWidth <= 0) {
        return 2;
    }

    return Math.max(
        2,
        Math.ceil((containerWidth * 2) / contentWidth),
        Math.ceil(containerWidth / contentWidth) + 1,
    );
}

export function normalizeNoticeOffset(offset: number, contentWidth: number) {
    if (contentWidth <= 0 || !Number.isFinite(offset)) {
        return 0;
    }

    return ((offset % contentWidth) + contentWidth) % contentWidth;
}

export function shouldPauseNoticeMarquee(
    state: NoticeMarqueePauseState,
): boolean {
    return (
        state.hovered ||
        state.dragging ||
        state.focused ||
        state.userPaused ||
        !state.pageVisible ||
        !state.inViewport ||
        state.reducedMotion ||
        state.touchReleasePaused
    );
}
