import { Fragment, type ReactNode, type Ref } from 'react';
import { Pause, Play } from 'lucide-react';
import { useNoticeMarquee } from '@/hooks/use-notice-marquee';
import type {
    NoticeStripDocument,
    NoticeStripItem,
    NoticeStripTextNode,
} from '@/types/public';

type NoticeStripParagraph = NoticeStripDocument['content'][number];
type NoticeNode =
    | NoticeStripDocument
    | NoticeStripParagraph
    | NoticeStripTextNode;

function isSafeNoticeLink(href: string): boolean {
    const hasControlCharacters = href.split('').some((character) => {
        const code = character.charCodeAt(0);

        return code <= 0x20 || code === 0x7f;
    });

    if (href === '' || hasControlCharacters) {
        return false;
    }

    try {
        return ['http:', 'https:', 'mailto:'].includes(new URL(href).protocol);
    } catch {
        return false;
    }
}

function renderInline(node: NoticeNode, key: string): ReactNode {
    if (node.type === 'doc' || node.type === 'paragraph') {
        return node.content.map((child, index) =>
            renderInline(child, `${key}-${index}`),
        );
    }

    if (node.type !== 'text' || !('text' in node)) {
        return null;
    }

    let child: ReactNode = node.text;

    for (const [index, mark] of (node.marks ?? []).entries()) {
        if (mark.type === 'bold') {
            child = <strong key={`${key}-bold-${index}`}>{child}</strong>;
        } else if (mark.type === 'italic') {
            child = <em key={`${key}-italic-${index}`}>{child}</em>;
        } else if (mark.type === 'underline') {
            child = <u key={`${key}-underline-${index}`}>{child}</u>;
        } else if (
            mark.type === 'link' &&
            typeof mark.attrs?.href === 'string' &&
            isSafeNoticeLink(mark.attrs.href)
        ) {
            child = (
                <a
                    key={`${key}-link-${index}`}
                    href={mark.attrs.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2"
                >
                    {child}
                </a>
            );
        }
    }

    return <Fragment key={key}>{child}</Fragment>;
}

function NoticeCopy({
    items,
    copyIndex,
    copyRef,
}: {
    items: NoticeStripItem[];
    copyIndex: number;
    copyRef?: Ref<HTMLDivElement>;
}) {
    return (
        <div
            ref={copyRef}
            className="flex w-max shrink-0 items-center gap-8 px-4 py-2 text-sm whitespace-nowrap"
            aria-hidden={copyIndex > 0}
        >
            {items.map((item) => (
                <span key={item.id} className="inline-flex items-center gap-2">
                    <span
                        aria-hidden="true"
                        className="size-1.5 rounded-full bg-current"
                    />
                    {renderInline(item.content, `notice-${item.id}`)}
                </span>
            ))}
        </div>
    );
}

export function NoticeStrip({ items }: { items: NoticeStripItem[] }) {
    if (items.length === 0) {
        return null;
    }

    const marquee = useNoticeMarquee(
        Math.max(...items.map((item) => item.pixels_per_second)),
    );

    return (
        <div
            ref={marquee.containerRef}
            role="region"
            aria-label="সাইটের বিজ্ঞপ্তি"
            aria-live="off"
            tabIndex={0}
            data-paused={marquee.paused}
            onPointerEnter={marquee.onPointerEnter}
            onPointerLeave={marquee.onPointerLeave}
            onPointerDown={marquee.onPointerDown}
            onPointerMove={marquee.onPointerMove}
            onPointerUp={marquee.onPointerUp}
            onPointerCancel={marquee.onPointerCancel}
            onClickCapture={marquee.onClickCapture}
            onKeyDown={marquee.onKeyDown}
            onFocusCapture={marquee.onFocusCapture}
            onBlurCapture={marquee.onBlurCapture}
            className={`relative border-y bg-amber-50 text-amber-950 dark:bg-amber-950/40 dark:text-amber-100 ${
                marquee.dragging ? 'cursor-grabbing select-none' : 'cursor-grab'
            } ${marquee.reducedMotion ? 'overflow-x-auto' : 'overflow-hidden'}`}
            style={{ touchAction: 'pan-y' }}
        >
            <div
                ref={marquee.trackRef}
                className="flex w-max"
                style={{
                    transform: 'translate3d(0, 0, 0)',
                    willChange: marquee.reducedMotion ? 'auto' : 'transform',
                }}
            >
                {Array.from({ length: marquee.copyCount }, (_, index) => (
                    <NoticeCopy
                        key={index}
                        items={items}
                        copyIndex={index}
                        copyRef={index === 0 ? marquee.copyRef : undefined}
                    />
                ))}
            </div>
            <button
                type="button"
                aria-label={
                    marquee.userPaused
                        ? 'বিজ্ঞপ্তির চলাচল চালু করুন'
                        : 'বিজ্ঞপ্তির চলাচল থামান'
                }
                aria-pressed={marquee.userPaused}
                onClick={() => marquee.setUserPaused(!marquee.userPaused)}
                className="absolute top-0 right-0 bottom-0 z-10 inline-flex w-12 items-center justify-center border-l bg-amber-100/95 dark:bg-amber-900/95"
            >
                {marquee.userPaused ? (
                    <Play aria-hidden="true" className="size-4" />
                ) : (
                    <Pause aria-hidden="true" className="size-4" />
                )}
            </button>
        </div>
    );
}
