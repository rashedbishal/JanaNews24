import {
    useEffect,
    useCallback,
    useRef,
    useState,
    type FocusEvent,
    type KeyboardEvent,
    type MouseEvent,
    type PointerEvent,
} from 'react';
import {
    getNoticeCopyCount,
    normalizeNoticeOffset,
    shouldPauseNoticeMarquee,
} from '@/lib/notice-marquee';

type PointerDrag = {
    id: number;
    startX: number;
    startOffset: number;
    pointerType: string;
};

export function useNoticeMarquee(pixelsPerSecond: number) {
    const containerRef = useRef<HTMLDivElement>(null);
    const trackRef = useRef<HTMLDivElement>(null);
    const copyRef = useRef<HTMLDivElement>(null);
    const metrics = useRef({ containerWidth: 0, contentWidth: 0 });
    const offset = useRef(0);
    const pointerDrag = useRef<PointerDrag | null>(null);
    const didDrag = useRef(false);
    const suppressClick = useRef(false);
    const touchResumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [copyCount, setCopyCount] = useState(2);
    const [hovered, setHovered] = useState(false);
    const [dragging, setDragging] = useState(false);
    const [focused, setFocused] = useState(false);
    const [pageVisible, setPageVisible] = useState(true);
    const [inViewport, setInViewport] = useState(true);
    const [reducedMotion, setReducedMotion] = useState(false);
    const [touchReleasePaused, setTouchReleasePaused] = useState(false);

    const paused = shouldPauseNoticeMarquee({
        hovered,
        dragging,
        focused,
        pageVisible,
        inViewport,
        reducedMotion,
        touchReleasePaused,
    });

    const updateTransform = useCallback((): void => {
        const track = trackRef.current;

        if (!track) {
            return;
        }

        // The copies fill the strip, so shifting by less than one copy loops
        // without ever showing a gap.
        const position = -normalizeNoticeOffset(
            offset.current,
            metrics.current.contentWidth,
        );

        track.style.transform = `translate3d(${position}px, 0, 0)`;
    }, []);

    useEffect(() => {
        const container = containerRef.current;
        const copy = copyRef.current;

        if (!container || !copy) {
            return;
        }

        let mounted = true;
        const measure = () => {
            metrics.current = {
                containerWidth: container.clientWidth,
                contentWidth: copy.getBoundingClientRect().width,
            };
            offset.current = normalizeNoticeOffset(
                offset.current,
                metrics.current.contentWidth,
            );
            setCopyCount(
                getNoticeCopyCount(
                    metrics.current.containerWidth,
                    metrics.current.contentWidth,
                ),
            );
            updateTransform();
        };
        const resizeObserver =
            typeof ResizeObserver === 'undefined'
                ? null
                : new ResizeObserver(measure);
        resizeObserver?.observe(container);
        resizeObserver?.observe(copy);
        window.addEventListener('resize', measure);
        document.fonts.addEventListener('loadingdone', measure);
        void document.fonts.ready.then(() => {
            if (mounted) {
                measure();
            }
        });
        measure();

        return () => {
            mounted = false;
            resizeObserver?.disconnect();
            window.removeEventListener('resize', measure);
            document.fonts.removeEventListener('loadingdone', measure);
        };
    }, [reducedMotion, updateTransform]);

    useEffect(() => {
        const media = window.matchMedia('(prefers-reduced-motion: reduce)');
        const updateMotionPreference = () => setReducedMotion(media.matches);

        updateMotionPreference();
        media.addEventListener('change', updateMotionPreference);

        const visibilityChange = () => setPageVisible(!document.hidden);
        document.addEventListener('visibilitychange', visibilityChange);

        const container = containerRef.current;
        const observer =
            container && typeof IntersectionObserver !== 'undefined'
                ? new IntersectionObserver(
                      ([entry]) => setInViewport(entry.isIntersecting),
                      { threshold: 0 },
                  )
                : null;

        if (container && observer) {
            observer.observe(container);
        }

        return () => {
            media.removeEventListener('change', updateMotionPreference);
            document.removeEventListener('visibilitychange', visibilityChange);
            observer?.disconnect();
        };
    }, []);

    useEffect(() => {
        if (paused || reducedMotion) {
            return;
        }

        let frame = 0;
        let previousTime = 0;
        const animate = (time: number) => {
            if (previousTime > 0) {
                const deltaSeconds = Math.min(
                    (time - previousTime) / 1000,
                    0.05,
                );
                offset.current = normalizeNoticeOffset(
                    offset.current + deltaSeconds * pixelsPerSecond,
                    metrics.current.contentWidth,
                );
                updateTransform();
            }

            previousTime = time;
            frame = window.requestAnimationFrame(animate);
        };

        frame = window.requestAnimationFrame(animate);

        return () => window.cancelAnimationFrame(frame);
    }, [paused, pixelsPerSecond, reducedMotion, copyCount, updateTransform]);

    useEffect(
        () => () => {
            if (touchResumeTimer.current !== null) {
                clearTimeout(touchResumeTimer.current);
            }
        },
        [],
    );

    function onPointerEnter(event: PointerEvent<HTMLDivElement>): void {
        if (
            event.pointerType === 'mouse' &&
            window.matchMedia('(pointer: fine)').matches
        ) {
            setHovered(true);
        }
    }

    function onPointerLeave(event: PointerEvent<HTMLDivElement>): void {
        if (event.pointerType === 'mouse') {
            setHovered(false);
        }
    }

    function onPointerDown(event: PointerEvent<HTMLDivElement>): void {
        if (event.button !== 0) {
            return;
        }

        // A drag may start on a link, so nothing is captured until the pointer
        // really moves; a plain click on a link still reaches the link.
        pointerDrag.current = {
            id: event.pointerId,
            startX: event.clientX,
            startOffset: offset.current,
            pointerType: event.pointerType,
        };
        didDrag.current = false;
    }

    function onPointerMove(event: PointerEvent<HTMLDivElement>): void {
        const drag = pointerDrag.current;

        if (!drag || drag.id !== event.pointerId) {
            return;
        }

        const delta = event.clientX - drag.startX;

        if (!didDrag.current) {
            if (Math.abs(delta) <= 5) {
                return;
            }

            didDrag.current = true;
            event.currentTarget.setPointerCapture(event.pointerId);
            setDragging(true);
        }

        offset.current = normalizeNoticeOffset(
            drag.startOffset - delta,
            metrics.current.contentWidth,
        );
        updateTransform();
    }

    function finishPointer(event: PointerEvent<HTMLDivElement>): void {
        const drag = pointerDrag.current;

        if (!drag || drag.id !== event.pointerId) {
            return;
        }

        pointerDrag.current = null;
        setDragging(false);

        if (didDrag.current) {
            // The click that follows a drag must not open the link under it.
            suppressClick.current = true;
            window.setTimeout(() => {
                suppressClick.current = false;
            }, 0);
        }

        if (drag.pointerType === 'touch') {
            setTouchReleasePaused(true);

            if (touchResumeTimer.current !== null) {
                clearTimeout(touchResumeTimer.current);
            }

            touchResumeTimer.current = setTimeout(
                () => setTouchReleasePaused(false),
                1500,
            );
        }
    }

    function onClickCapture(event: MouseEvent<HTMLDivElement>): void {
        if (!suppressClick.current) {
            return;
        }

        suppressClick.current = false;
        event.preventDefault();
        event.stopPropagation();
    }

    function onKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
            return;
        }

        event.preventDefault();
        const direction = event.key === 'ArrowRight' ? -1 : 1;
        offset.current = normalizeNoticeOffset(
            offset.current + direction * 80,
            metrics.current.contentWidth,
        );
        updateTransform();
    }

    return {
        containerRef,
        trackRef,
        copyRef,
        copyCount,
        paused,
        dragging,
        reducedMotion,
        onPointerEnter,
        onPointerLeave,
        onPointerDown,
        onPointerMove,
        onPointerUp: finishPointer,
        onPointerCancel: finishPointer,
        onClickCapture,
        onKeyDown,
        // Only keyboard focus holds the strip still. A mouse click also focuses
        // the link or strip, and that must not leave it paused after release.
        onFocusCapture: (event: FocusEvent<HTMLDivElement>) =>
            setFocused(event.target.matches(':focus-visible')),
        onBlurCapture: (event: FocusEvent<HTMLDivElement>) =>
            setFocused(
                event.currentTarget.contains(event.relatedTarget) &&
                    event.relatedTarget instanceof Element &&
                    event.relatedTarget.matches(':focus-visible'),
            ),
    };
}
