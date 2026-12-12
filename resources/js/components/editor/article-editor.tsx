import { useEffect, useMemo, useRef, useState } from 'react';
import {
    EditorContent,
    NodeViewWrapper,
    ReactNodeViewRenderer,
    useEditor,
} from '@tiptap/react';
import { mergeAttributes, Node, type JSONContent } from '@tiptap/core';
import { Blockquote } from '@tiptap/extension-blockquote';
import { Bold } from '@tiptap/extension-bold';
import { BulletList } from '@tiptap/extension-bullet-list';
import { Document } from '@tiptap/extension-document';
import { HardBreak } from '@tiptap/extension-hard-break';
import { Heading } from '@tiptap/extension-heading';
import { History } from '@tiptap/extension-history';
import { Italic } from '@tiptap/extension-italic';
import { Link } from '@tiptap/extension-link';
import { ListItem } from '@tiptap/extension-list-item';
import { OrderedList } from '@tiptap/extension-ordered-list';
import { Paragraph } from '@tiptap/extension-paragraph';
import { Placeholder } from '@tiptap/extension-placeholder';
import { Text } from '@tiptap/extension-text';
import {
    Image,
    Link2,
    List,
    ListOrdered,
    Redo2,
    Undo2,
    Video,
} from 'lucide-react';
import { toast } from 'sonner';
import {
    MediaPicker,
    type MediaPickerItem,
} from '@/components/admin/media-picker';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { resolve } from '@/routes/admin/external-videos';

type VideoProvider = 'youtube' | 'facebook';

type ResolvedVideo = {
    id: number;
    provider: VideoProvider;
    provider_video_id: string;
    title: string;
    caption: string | null;
};

type Props = {
    value: JSONContent;
    onChange: (content: JSONContent) => void;
    placeholder?: string;
    error?: string;
    className?: string;
};

type EditorNodeAttributes = {
    mediaId?: number | null;
    src?: string | null;
    alt?: string | null;
    caption?: string | null;
    credit?: string | null;
    externalVideoId?: number | null;
    provider?: VideoProvider | null;
    providerVideoId?: string | null;
    articleId?: number | null;
    title?: string | null;
};

function isSafeLink(value: string): boolean {
    const url = value.trim();
    const hasControlCharacters = url.split('').some((character) => {
        const code = character.charCodeAt(0);

        return code <= 0x20 || code === 0x7f;
    });

    if (url === '' || hasControlCharacters) {
        return false;
    }

    if (url.startsWith('/') && !url.startsWith('//')) {
        return true;
    }

    try {
        const parsed = new URL(url);

        return ['http:', 'https:', 'mailto:'].includes(parsed.protocol);
    } catch {
        return false;
    }
}

function videoEmbedUrl(
    provider: VideoProvider,
    providerVideoId: string,
): string {
    if (!/^[A-Za-z0-9_-]{3,100}$/.test(providerVideoId)) {
        return '';
    }

    if (provider === 'youtube') {
        return `https://www.youtube-nocookie.com/embed/${providerVideoId}`;
    }

    const canonicalUrl = `https://www.facebook.com/watch/?v=${providerVideoId}`;

    return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(canonicalUrl)}&show_text=false`;
}

function MediaImageNodeView({
    node,
}: {
    node: { attrs: EditorNodeAttributes };
}) {
    const { src, alt, caption, credit } = node.attrs;

    return (
        <NodeViewWrapper as="figure" className="my-5 rounded-lg border p-3">
            {src && (
                <img
                    src={src}
                    alt={alt ?? ''}
                    className="mx-auto max-h-[32rem] max-w-full rounded object-contain"
                />
            )}
            {(caption || credit) && (
                <figcaption className="mt-2 text-center text-sm text-muted-foreground">
                    {caption}
                    {caption && credit ? ' · ' : ''}
                    {credit}
                </figcaption>
            )}
        </NodeViewWrapper>
    );
}

function VideoEmbedNodeView({
    node,
}: {
    node: { attrs: EditorNodeAttributes };
}) {
    const { provider, providerVideoId, caption } = node.attrs;
    const src =
        provider && providerVideoId
            ? videoEmbedUrl(provider, providerVideoId)
            : '';

    return (
        <NodeViewWrapper as="figure" className="my-5 space-y-2">
            {src && (
                <div className="aspect-video overflow-hidden rounded-lg bg-muted">
                    <iframe
                        src={src}
                        title={caption ?? 'ভিডিও'}
                        className="size-full"
                        loading="lazy"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                    />
                </div>
            )}
            {caption && (
                <figcaption className="text-center text-sm text-muted-foreground">
                    {caption}
                </figcaption>
            )}
        </NodeViewWrapper>
    );
}

const ArticleImage = Node.create({
    name: 'image',
    group: 'block',
    atom: true,
    draggable: true,
    addAttributes() {
        return {
            mediaId: { default: null },
            src: { default: null },
            alt: { default: null },
            caption: { default: null },
            credit: { default: null },
        };
    },
    parseHTML() {
        return [];
    },
    renderHTML({ node, HTMLAttributes }) {
        const { src, alt, caption, credit } =
            node.attrs as EditorNodeAttributes;
        const captionText = [caption, credit].filter(Boolean).join(' · ');

        return [
            'figure',
            mergeAttributes(HTMLAttributes, {
                'data-type': 'image',
                class: 'article-image',
            }),
            ['img', { src, alt: alt ?? '' }],
            ...(captionText ? [['figcaption', {}, captionText]] : []),
        ];
    },
    addNodeView() {
        return ReactNodeViewRenderer(MediaImageNodeView);
    },
});

const VideoEmbed = Node.create({
    name: 'videoEmbed',
    group: 'block',
    atom: true,
    draggable: true,
    addAttributes() {
        return {
            externalVideoId: { default: null },
            provider: { default: null },
            providerVideoId: { default: null },
            caption: { default: null },
        };
    },
    parseHTML() {
        return [];
    },
    renderHTML({ node, HTMLAttributes }) {
        const { provider, providerVideoId, caption } =
            node.attrs as EditorNodeAttributes;
        const src =
            provider && providerVideoId
                ? videoEmbedUrl(provider, providerVideoId)
                : '';

        return [
            'figure',
            mergeAttributes(HTMLAttributes, {
                'data-type': 'videoEmbed',
                class: 'article-video',
            }),
            ...(src
                ? [
                      [
                          'iframe',
                          {
                              src,
                              title: caption ?? 'ভিডিও',
                              loading: 'lazy',
                              referrerpolicy: 'strict-origin-when-cross-origin',
                              allowfullscreen: 'true',
                          },
                      ],
                  ]
                : []),
            ...(caption ? [['figcaption', {}, caption]] : []),
        ];
    },
    addNodeView() {
        return ReactNodeViewRenderer(VideoEmbedNodeView);
    },
});

const RelatedLink = Node.create({
    name: 'relatedLink',
    group: 'inline',
    inline: true,
    atom: true,
    addAttributes() {
        return {
            articleId: { default: null },
            title: { default: null },
        };
    },
    parseHTML() {
        return [];
    },
    renderHTML({ node, HTMLAttributes }) {
        const { articleId, title } = node.attrs as EditorNodeAttributes;

        return [
            'span',
            mergeAttributes(HTMLAttributes, {
                'data-type': 'relatedLink',
                'data-article-id': articleId,
                class: 'related-article',
            }),
            `আরও পড়ুন: ${title ?? ''}`,
        ];
    },
});

const editorExtensions = [
    Document,
    Paragraph,
    Text,
    Heading.configure({ levels: [2, 3, 4] }),
    Bold,
    Italic,
    Link.configure({
        autolink: false,
        linkOnPaste: false,
        openOnClick: false,
        HTMLAttributes: { target: '_blank', rel: 'noopener noreferrer' },
        isAllowedUri: (url, { defaultValidate }) =>
            isSafeLink(url) && defaultValidate(url),
    }),
    BulletList,
    OrderedList,
    ListItem,
    Blockquote,
    HardBreak,
    History,
    Placeholder.configure({ placeholder: 'এখানে সংবাদ লিখুন…' }),
    ArticleImage,
    VideoEmbed,
    RelatedLink,
];

function xsrfToken(): string | undefined {
    const cookie = document.cookie
        .split('; ')
        .find((entry) => entry.startsWith('XSRF-TOKEN='));

    if (!cookie) {
        return undefined;
    }

    return decodeURIComponent(cookie.slice('XSRF-TOKEN='.length));
}

function parseResolvedVideo(value: unknown): ResolvedVideo {
    if (
        typeof value !== 'object' ||
        value === null ||
        !('id' in value) ||
        typeof value.id !== 'number' ||
        !('provider' in value) ||
        (value.provider !== 'youtube' && value.provider !== 'facebook') ||
        !('provider_video_id' in value) ||
        typeof value.provider_video_id !== 'string' ||
        !('title' in value) ||
        typeof value.title !== 'string' ||
        !('caption' in value) ||
        (value.caption !== null && typeof value.caption !== 'string')
    ) {
        throw new Error('ভিডিও সার্ভারের উত্তরটি সঠিক নয়।');
    }

    return {
        id: value.id,
        provider: value.provider,
        provider_video_id: value.provider_video_id,
        title: value.title,
        caption: value.caption,
    };
}

function stripPastedStyles(html: string): string {
    const documentFragment = new DOMParser().parseFromString(html, 'text/html');

    documentFragment
        .querySelectorAll('script, style, iframe, object, embed, img')
        .forEach((element) => element.remove());

    documentFragment.body.querySelectorAll('*').forEach((element) => {
        for (const attribute of Array.from(element.attributes)) {
            if (element.tagName !== 'A' || attribute.name !== 'href') {
                element.removeAttribute(attribute.name);
            }
        }

        if (
            element.tagName === 'A' &&
            !isSafeLink(element.getAttribute('href') ?? '')
        ) {
            element.replaceWith(...Array.from(element.childNodes));
        }
    });

    return documentFragment.body.innerHTML;
}

export function ArticleEditor({
    value,
    onChange,
    placeholder = 'এখানে সংবাদ লিখুন…',
    error,
    className,
}: Props) {
    const [wordCount, setWordCount] = useState(0);
    const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
    const [videoDialogOpen, setVideoDialogOpen] = useState(false);
    const [videoUrl, setVideoUrl] = useState('');
    const [videoCaption, setVideoCaption] = useState('');
    const [videoError, setVideoError] = useState<string | null>(null);
    const [resolvingVideo, setResolvingVideo] = useState(false);
    const [relatedDialogOpen, setRelatedDialogOpen] = useState(false);
    const [relatedArticleId, setRelatedArticleId] = useState('');
    const [relatedTitle, setRelatedTitle] = useState('');

    const onChangeRef = useRef(onChange);
    onChangeRef.current = onChange;
    const extensions = useMemo(
        () => [
            ...editorExtensions.filter(
                (extension) => extension.name !== 'placeholder',
            ),
            Placeholder.configure({ placeholder }),
        ],
        [placeholder],
    );
    const editor = useEditor(
        {
            extensions,
            content: value,
            immediatelyRender: false,
            editorProps: {
                attributes: {
                    class: 'min-h-80 px-4 py-3 outline-none',
                    'aria-label': 'সংবাদ লেখা',
                    spellcheck: 'true',
                },
                transformPastedHTML: stripPastedStyles,
            },
            onCreate: ({ editor: currentEditor }) => {
                setWordCount(
                    currentEditor.getText().trim().split(/\s+/).filter(Boolean)
                        .length,
                );
            },
            onUpdate: ({ editor: currentEditor }) => {
                const text = currentEditor.getText().trim();

                setWordCount(text === '' ? 0 : text.split(/\s+/).length);
                onChangeRef.current(currentEditor.getJSON());
            },
        },
        [extensions],
    );

    useEffect(() => {
        if (!editor) {
            return;
        }

        if (JSON.stringify(editor.getJSON()) !== JSON.stringify(value)) {
            editor.commands.setContent(value, { emitUpdate: false });
        }
    }, [editor, value]);

    function insertImage(selection: MediaPickerItem | MediaPickerItem[]): void {
        const image = Array.isArray(selection) ? selection[0] : selection;

        if (!editor || !image || image.media_type !== 'image') {
            return;
        }

        editor
            .chain()
            .focus()
            .insertContent({
                type: 'image',
                attrs: {
                    mediaId: image.id,
                    src: image.url,
                    alt: image.alt,
                    caption: image.caption,
                    credit: image.credit,
                },
            })
            .run();
    }

    async function insertVideo(): Promise<void> {
        if (!editor || videoUrl.trim() === '') {
            setVideoError('ভিডিও লিংক লিখুন।');
            return;
        }

        setResolvingVideo(true);
        setVideoError(null);

        try {
            const response = await fetch(resolve.url(), {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                    ...(xsrfToken() ? { 'X-XSRF-TOKEN': xsrfToken()! } : {}),
                },
                body: JSON.stringify({ url: videoUrl }),
            });

            const result: unknown = await response.json();

            if (!response.ok) {
                if (
                    typeof result === 'object' &&
                    result !== null &&
                    'errors' in result &&
                    typeof result.errors === 'object' &&
                    result.errors !== null &&
                    'url' in result.errors &&
                    Array.isArray(result.errors.url)
                ) {
                    throw new Error(String(result.errors.url[0]));
                }

                throw new Error('ভিডিও লিংক যাচাই করা যায়নি।');
            }

            const video = parseResolvedVideo(result);

            editor
                .chain()
                .focus()
                .insertContent({
                    type: 'videoEmbed',
                    attrs: {
                        externalVideoId: video.id,
                        provider: video.provider,
                        providerVideoId: video.provider_video_id,
                        caption: videoCaption.trim() || video.caption,
                    },
                })
                .run();
            setVideoDialogOpen(false);
            setVideoUrl('');
            setVideoCaption('');
        } catch (cause) {
            const message =
                cause instanceof Error ? cause.message : 'ভিডিও যোগ করা যায়নি।';

            setVideoError(message);
            toast.error(message);
        } finally {
            setResolvingVideo(false);
        }
    }

    function insertRelatedLink(): void {
        const articleId = Number(relatedArticleId);

        if (!editor || !Number.isInteger(articleId) || articleId < 1) {
            return;
        }

        const title = relatedTitle.trim();

        if (!title) {
            return;
        }

        editor
            .chain()
            .focus()
            .insertContent({
                type: 'relatedLink',
                attrs: { articleId, title },
            })
            .run();
        setRelatedDialogOpen(false);
        setRelatedArticleId('');
        setRelatedTitle('');
    }

    function setLink(): void {
        if (!editor) {
            return;
        }

        const href = window.prompt('লিংকের ঠিকানা লিখুন');

        if (href === null) {
            return;
        }

        if (!isSafeLink(href)) {
            toast.error('নিরাপদ ওয়েব লিংক লিখুন।');
            return;
        }

        editor.chain().focus().extendMarkRange('link').setLink({ href }).run();
    }

    return (
        <div
            className={`overflow-hidden rounded-lg border ${
                error ? 'border-destructive' : 'border-input'
            } ${className ?? ''}`}
        >
            <div
                role="toolbar"
                aria-label="লেখা সম্পাদনা"
                className="flex flex-wrap gap-1 border-b bg-muted/40 p-2"
            >
                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    aria-label="গাঢ় লেখা"
                    disabled={!editor}
                    onClick={() => editor?.chain().focus().toggleBold().run()}
                >
                    <strong>গাঢ়</strong>
                </Button>
                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    aria-label="তির্যক লেখা"
                    disabled={!editor}
                    onClick={() => editor?.chain().focus().toggleItalic().run()}
                >
                    <em>তির্যক</em>
                </Button>
                {[2, 3, 4].map((level) => (
                    <Button
                        key={level}
                        type="button"
                        size="sm"
                        variant="outline"
                        aria-label={`শিরোনাম ${level}`}
                        disabled={!editor}
                        onClick={() =>
                            editor
                                ?.chain()
                                .focus()
                                .toggleHeading({ level: level as 2 | 3 | 4 })
                                .run()
                        }
                    >
                        H{level}
                    </Button>
                ))}
                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    aria-label="বুলেট তালিকা"
                    disabled={!editor}
                    onClick={() =>
                        editor?.chain().focus().toggleBulletList().run()
                    }
                >
                    <List />
                </Button>
                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    aria-label="নম্বর তালিকা"
                    disabled={!editor}
                    onClick={() =>
                        editor?.chain().focus().toggleOrderedList().run()
                    }
                >
                    <ListOrdered />
                </Button>
                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    aria-label="উদ্ধৃতি"
                    disabled={!editor}
                    onClick={() =>
                        editor?.chain().focus().toggleBlockquote().run()
                    }
                >
                    উদ্ধৃতি
                </Button>
                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    aria-label="লিংক যোগ করুন"
                    disabled={!editor || editor.state.selection.empty}
                    onClick={setLink}
                >
                    <Link2 />
                    লিংক
                </Button>
                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    aria-label="ছবি যোগ করুন"
                    disabled={!editor}
                    onClick={() => setMediaPickerOpen(true)}
                >
                    <Image />
                    ছবি
                </Button>
                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    aria-label="ভিডিও এমবেড"
                    disabled={!editor}
                    onClick={() => setVideoDialogOpen(true)}
                >
                    <Video />
                    ভিডিও
                </Button>
                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    aria-label="সম্পর্কিত সংবাদ"
                    disabled={!editor}
                    onClick={() => setRelatedDialogOpen(true)}
                >
                    আরও পড়ুন
                </Button>
                <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label="পূর্বাবস্থায় ফেরান"
                    disabled={!editor?.can().undo()}
                    onClick={() => editor?.chain().focus().undo().run()}
                >
                    <Undo2 />
                </Button>
                <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label="পুনরায় করুন"
                    disabled={!editor?.can().redo()}
                    onClick={() => editor?.chain().focus().redo().run()}
                >
                    <Redo2 />
                </Button>
            </div>

            <EditorContent editor={editor} />
            <div className="flex items-center justify-between border-t px-4 py-2 text-xs text-muted-foreground">
                <span>{wordCount} শব্দ</span>
                {error && <span role="alert">{error}</span>}
            </div>

            <MediaPicker
                open={mediaPickerOpen}
                onOpenChange={setMediaPickerOpen}
                type="image"
                onSelect={insertImage}
            />

            <Dialog
                open={videoDialogOpen}
                onOpenChange={(open) => {
                    setVideoDialogOpen(open);
                    if (!open) {
                        setVideoError(null);
                    }
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>ভিডিও এমবেড করুন</DialogTitle>
                        <DialogDescription>
                            YouTube বা Facebook ভিডিওর লিংক দিন।
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-3">
                        <Input
                            type="url"
                            value={videoUrl}
                            placeholder="https://youtu.be/…"
                            onChange={(event) =>
                                setVideoUrl(event.currentTarget.value)
                            }
                            aria-invalid={Boolean(videoError)}
                        />
                        <Input
                            value={videoCaption}
                            placeholder="ক্যাপশন (ঐচ্ছিক)"
                            onChange={(event) =>
                                setVideoCaption(event.currentTarget.value)
                            }
                        />
                        {videoError && (
                            <p
                                role="alert"
                                className="text-sm text-destructive"
                            >
                                {videoError}
                            </p>
                        )}
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            disabled={resolvingVideo || videoUrl.trim() === ''}
                            onClick={() => void insertVideo()}
                        >
                            {resolvingVideo ? 'যাচাই হচ্ছে…' : 'ভিডিও যোগ করুন'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog
                open={relatedDialogOpen}
                onOpenChange={setRelatedDialogOpen}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>সম্পর্কিত সংবাদ যোগ করুন</DialogTitle>
                        <DialogDescription>
                            সংবাদটির আইডি ও প্রদর্শিত শিরোনাম লিখুন।
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-3">
                        <Input
                            type="number"
                            min={1}
                            value={relatedArticleId}
                            placeholder="সংবাদ আইডি"
                            onChange={(event) =>
                                setRelatedArticleId(event.currentTarget.value)
                            }
                        />
                        <Input
                            value={relatedTitle}
                            placeholder="শিরোনাম"
                            onChange={(event) =>
                                setRelatedTitle(event.currentTarget.value)
                            }
                        />
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            disabled={
                                relatedArticleId === '' ||
                                relatedTitle.trim() === ''
                            }
                            onClick={insertRelatedLink}
                        >
                            যোগ করুন
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
