import { csrfToken } from '@/lib/csrf';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
    EditorContent,
    NodeViewWrapper,
    ReactNodeViewRenderer,
    useEditor,
    type NodeViewProps,
} from '@tiptap/react';
import {
    mergeAttributes,
    Node,
    type Editor,
    type JSONContent,
} from '@tiptap/core';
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
import { toast } from 'sonner';
import {
    MediaPicker,
    type MediaPickerItem,
} from '@/components/admin/media-picker';
import { EditorToolbar } from '@/components/editor/editor-toolbar';
import { VideoFacade } from '@/components/public/video-facade';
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
import { Label } from '@/components/ui/label';
import { useT } from '@/i18n';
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
    value: JSONContent | null;
    onChange: (content: JSONContent) => void;
    onInitialContent?: (content: JSONContent) => void;
    placeholder?: string;
    error?: string;
    className?: string;
    editable?: boolean;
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

type EditorSelection = {
    from: number;
    to: number;
};

const emptyDocument: JSONContent = {
    type: 'doc',
    content: [{ type: 'paragraph' }],
};

export function normalizeLinkHref(value: string): string | null {
    const url = value.trim();
    const hasControlCharacters = url.split('').some((character) => {
        const code = character.charCodeAt(0);

        return code <= 0x20 || code === 0x7f;
    });

    if (url === '' || hasControlCharacters || url.startsWith('/')) {
        return null;
    }

    const candidate = /^[a-z][a-z\d+.-]*:/i.test(url) ? url : `https://${url}`;

    try {
        const parsed = new URL(candidate);

        if (
            !['http:', 'https:', 'mailto:'].includes(parsed.protocol) ||
            (['http:', 'https:'].includes(parsed.protocol) &&
                parsed.hostname === '')
        ) {
            return null;
        }

        return candidate;
    } catch {
        return null;
    }
}

function isSafeLink(value: string): boolean {
    return normalizeLinkHref(value) !== null;
}

function MediaImageNodeView({ node }: NodeViewProps) {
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

function VideoEmbedNodeView({ node }: NodeViewProps) {
    const { t } = useT();
    const { provider, providerVideoId, caption } = node.attrs;

    return (
        <NodeViewWrapper className="my-5">
            <VideoFacade
                provider={provider}
                providerVideoId={providerVideoId}
                title={caption ?? t('editor.video')}
                caption={caption}
            />
        </NodeViewWrapper>
    );
}

function RelatedLinkNodeView({ node }: NodeViewProps) {
    const { t } = useT();

    return (
        <NodeViewWrapper
            as="span"
            contentEditable={false}
            className="related-article"
        >
            <span>{t('editor.relatedPrefix')}</span>{' '}
            <span>{String(node.attrs.title ?? '')}</span>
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
        const { caption } = node.attrs as EditorNodeAttributes;

        return [
            'figure',
            mergeAttributes(HTMLAttributes, {
                'data-type': 'videoEmbed',
                class: 'article-video',
            }),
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
            title ?? '',
        ];
    },
    addNodeView() {
        return ReactNodeViewRenderer(RelatedLinkNodeView);
    },
});

export function createArticleEditorExtensions(placeholder: string) {
    return [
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
            defaultProtocol: 'https',
            HTMLAttributes: {
                target: '_blank',
                rel: 'noopener noreferrer',
            },
            isAllowedUri: (url, { defaultValidate }) =>
                isSafeLink(url) && defaultValidate(url),
        }),
        BulletList,
        OrderedList,
        ListItem,
        Blockquote,
        HardBreak,
        History,
        Placeholder.configure({ placeholder }),
        ArticleImage,
        VideoEmbed,
        RelatedLink,
    ];
}

function parseResolvedVideo(
    value: unknown,
    invalidResponseMessage: string,
): ResolvedVideo {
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
        throw new Error(invalidResponseMessage);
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

        if (element.tagName === 'A') {
            const href = normalizeLinkHref(element.getAttribute('href') ?? '');

            if (href === null) {
                element.replaceWith(...Array.from(element.childNodes));
            } else {
                element.setAttribute('href', href);
            }
        }
    });

    return documentFragment.body.innerHTML;
}

function setEditorDocument(
    editor: ReturnType<typeof useEditor>,
    value: JSONContent | null,
): { content: JSONContent; invalid: boolean } {
    if (!editor) {
        return { content: emptyDocument, invalid: false };
    }

    if (value === null) {
        editor.commands.setContent(emptyDocument, { emitUpdate: false });

        return { content: editor.getJSON(), invalid: false };
    }

    if (
        typeof value !== 'object' ||
        value.type !== 'doc' ||
        (value.content !== undefined && !Array.isArray(value.content))
    ) {
        editor.commands.setContent(emptyDocument, { emitUpdate: false });

        return { content: editor.getJSON(), invalid: true };
    }

    try {
        const applied = editor.commands.setContent(value, {
            emitUpdate: false,
        });

        if (!applied) {
            editor.commands.setContent(emptyDocument, { emitUpdate: false });

            return { content: editor.getJSON(), invalid: true };
        }

        return { content: editor.getJSON(), invalid: false };
    } catch {
        editor.commands.setContent(emptyDocument, { emitUpdate: false });

        return { content: editor.getJSON(), invalid: true };
    }
}

export function ArticleEditor({
    value,
    onChange,
    onInitialContent,
    placeholder,
    error,
    className,
    editable = true,
}: Props) {
    const { t, formatNumber } = useT();
    const placeholderText = placeholder ?? t('editor.placeholder');
    const [wordCount, setWordCount] = useState(0);
    const [invalidContent, setInvalidContent] = useState(false);
    const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
    const [linkDialogOpen, setLinkDialogOpen] = useState(false);
    const [linkHref, setLinkHref] = useState('');
    const [linkError, setLinkError] = useState<string | null>(null);
    const [videoDialogOpen, setVideoDialogOpen] = useState(false);
    const [videoUrl, setVideoUrl] = useState('');
    const [videoCaption, setVideoCaption] = useState('');
    const [videoError, setVideoError] = useState<string | null>(null);
    const [resolvingVideo, setResolvingVideo] = useState(false);
    const [relatedDialogOpen, setRelatedDialogOpen] = useState(false);
    const [relatedArticleId, setRelatedArticleId] = useState('');
    const [relatedTitle, setRelatedTitle] = useState('');
    const linkInputId = useId();
    const videoUrlInputId = useId();
    const videoCaptionInputId = useId();
    const videoErrorId = useId();
    const relatedIdInputId = useId();
    const relatedTitleInputId = useId();
    const dialogSelection = useRef<EditorSelection | null>(null);
    const linkSelection = useRef<EditorSelection | null>(null);

    const onChangeRef = useRef(onChange);
    onChangeRef.current = onChange;
    const onInitialContentRef = useRef(onInitialContent);
    onInitialContentRef.current = onInitialContent;
    const editorCreated = useRef(false);
    const initialDocument = useRef<string | null>(null);
    const valueRef = useRef(value);
    valueRef.current = value;
    const extensions = useMemo(
        () => createArticleEditorExtensions(placeholderText),
        [placeholderText],
    );
    const editor = useEditor(
        {
            extensions,
            content: emptyDocument,
            editable,
            immediatelyRender: false,
            editorProps: {
                attributes: {
                    class: 'article-editor-content min-h-80 px-4 py-3 break-words',
                    'aria-label': t('editor.content'),
                    spellcheck: 'true',
                },
                transformPastedHTML: stripPastedStyles,
            },
            onCreate: ({ editor: currentEditor }) => {
                editorCreated.current = true;
                const result = setEditorDocument(
                    currentEditor,
                    valueRef.current,
                );
                const content = result.content;
                setInvalidContent(result.invalid);
                initialDocument.current = JSON.stringify(content);
                onInitialContentRef.current?.(content);
                setWordCount(
                    currentEditor.getText().trim().split(/\s+/).filter(Boolean)
                        .length,
                );
            },
            onUpdate: ({ editor: currentEditor }) => {
                if (!editorCreated.current) {
                    return;
                }

                const content = currentEditor.getJSON();
                const snapshot = JSON.stringify(content);

                if (initialDocument.current === snapshot) {
                    initialDocument.current = null;

                    return;
                }

                initialDocument.current = null;
                const text = currentEditor.getText().trim();

                setWordCount(text === '' ? 0 : text.split(/\s+/).length);
                setInvalidContent(false);
                onChangeRef.current(content);
            },
        },
        [extensions],
    );

    useEffect(() => {
        editor?.setEditable(editable);
    }, [editable, editor]);

    useEffect(() => {
        if (!editor) {
            return;
        }

        if (JSON.stringify(editor.getJSON()) !== JSON.stringify(value)) {
            const result = setEditorDocument(editor, value);
            setInvalidContent(result.invalid);
        }
    }, [editor, value]);

    function rememberDialogSelection(): void {
        if (!editor) {
            return;
        }

        const { from, to } = editor.state.selection;
        dialogSelection.current = { from, to };
    }

    function restoreDialogSelection(currentEditor: Editor) {
        const selection = dialogSelection.current;
        const chain = currentEditor.chain().focus();

        return selection ? chain.setTextSelection(selection) : chain;
    }

    function openMediaPicker(): void {
        rememberDialogSelection();
        setMediaPickerOpen(true);
    }

    function openVideoDialog(): void {
        rememberDialogSelection();
        setVideoDialogOpen(true);
    }

    function openRelatedDialog(): void {
        rememberDialogSelection();
        setRelatedDialogOpen(true);
    }

    function openLinkDialog(): void {
        if (!editor) {
            return;
        }

        const { from, to } = editor.state.selection;
        linkSelection.current = { from, to };
        setLinkHref(String(editor.getAttributes('link').href ?? ''));
        setLinkError(null);
        setLinkDialogOpen(true);
    }

    function applyLink(): void {
        if (!editor) {
            return;
        }

        const href = normalizeLinkHref(linkHref);

        if (!href) {
            setLinkError(t('editor.linkDialog.invalidUrl'));

            return;
        }

        const selection = linkSelection.current;

        if (!selection) {
            return;
        }

        const chain = editor.chain().focus().setTextSelection(selection);

        if (selection.from === selection.to && !editor.isActive('link')) {
            chain
                .insertContent({
                    type: 'text',
                    text: href,
                    marks: [{ type: 'link', attrs: { href } }],
                })
                .run();
        } else {
            chain
                .extendMarkRange('link')
                .setLink({ href, target: '_blank', rel: 'noopener noreferrer' })
                .run();
        }

        setLinkDialogOpen(false);
        setLinkHref('');
        setLinkError(null);
    }

    function insertImage(selection: MediaPickerItem | MediaPickerItem[]): void {
        const image = Array.isArray(selection) ? selection[0] : selection;

        if (!editor || !image || image.media_type !== 'image') {
            return;
        }

        restoreDialogSelection(editor)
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
        setMediaPickerOpen(false);
    }

    async function insertVideo(): Promise<void> {
        if (!editor || videoUrl.trim() === '') {
            setVideoError(t('editor.videoDialog.enterUrl'));
            return;
        }

        setResolvingVideo(true);
        setVideoError(null);

        try {
            const token = csrfToken();
            let response: Response;

            try {
                response = await fetch(resolve.url(), {
                    method: 'POST',
                    credentials: 'same-origin',
                    headers: {
                        Accept: 'application/json',
                        'Content-Type': 'application/json',
                        ...(token ? { 'X-XSRF-TOKEN': token } : {}),
                    },
                    body: JSON.stringify({ url: videoUrl }),
                });
            } catch {
                throw new Error(t('editor.videoDialog.resolveFailed'));
            }

            let result: unknown;

            try {
                result = await response.json();
            } catch {
                throw new Error(t('editor.videoDialog.invalidResponse'));
            }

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
                    throw new Error(t('editor.videoDialog.invalidUrl'));
                }

                throw new Error(t('editor.videoDialog.resolveFailed'));
            }

            const video = parseResolvedVideo(
                result,
                t('editor.videoDialog.invalidResponse'),
            );

            restoreDialogSelection(editor)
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
                cause instanceof Error
                    ? cause.message
                    : t('editor.videoDialog.resolveFailed');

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

        restoreDialogSelection(editor)
            .insertContent({
                type: 'relatedLink',
                attrs: { articleId, title },
            })
            .run();
        setRelatedDialogOpen(false);
        setRelatedArticleId('');
        setRelatedTitle('');
    }

    return (
        <div
            data-admin-editor
            className={`overflow-hidden rounded-lg border ${
                error ? 'border-destructive' : 'border-input'
            } ${className ?? ''}`}
        >
            <EditorToolbar
                editor={editor}
                onLink={openLinkDialog}
                onImage={openMediaPicker}
                onVideo={openVideoDialog}
                onRelated={openRelatedDialog}
            />

            <EditorContent editor={editor} />
            <div className="flex items-center justify-between border-t px-4 py-2 text-xs text-muted-foreground">
                <span>
                    {t('editor.wordCount', {
                        count: formatNumber(wordCount),
                    })}
                </span>
                {invalidContent && (
                    <span role="alert">{t('editor.invalidContent')}</span>
                )}
                {error && <span role="alert">{error}</span>}
            </div>

            <MediaPicker
                open={mediaPickerOpen}
                onOpenChange={setMediaPickerOpen}
                type="image"
                onSelect={insertImage}
            />

            <Dialog
                open={linkDialogOpen}
                onOpenChange={(open) => {
                    setLinkDialogOpen(open);
                    if (!open) {
                        setLinkError(null);
                    }
                }}
            >
                <DialogContent
                    closeLabel={t('editor.closeDialog')}
                    className="admin-article-dialog"
                >
                    <DialogHeader>
                        <DialogTitle>
                            {t('editor.linkDialog.title')}
                        </DialogTitle>
                        <DialogDescription>
                            {t('editor.linkDialog.description')}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-3">
                        <Label htmlFor={linkInputId}>
                            {t('editor.linkDialog.url')}
                        </Label>
                        <Input
                            id={linkInputId}
                            type="text"
                            value={linkHref}
                            placeholder={t('editor.linkDialog.placeholder')}
                            onChange={(event) =>
                                setLinkHref(event.currentTarget.value)
                            }
                            onKeyDown={(event) => {
                                if (event.key === 'Enter') {
                                    event.preventDefault();
                                    applyLink();
                                }
                            }}
                            aria-invalid={Boolean(linkError)}
                            aria-describedby={
                                linkError ? `${linkInputId}-error` : undefined
                            }
                        />
                        {linkError && (
                            <p
                                id={`${linkInputId}-error`}
                                role="alert"
                                className="text-sm text-destructive"
                            >
                                {linkError}
                            </p>
                        )}
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setLinkDialogOpen(false)}
                        >
                            {t('common.cancel')}
                        </Button>
                        <Button type="button" onClick={applyLink}>
                            {t('editor.linkDialog.apply')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog
                open={videoDialogOpen}
                onOpenChange={(open) => {
                    if (resolvingVideo && !open) {
                        return;
                    }

                    setVideoDialogOpen(open);
                    if (!open) {
                        setVideoError(null);
                    }
                }}
            >
                <DialogContent
                    closeLabel={t('editor.closeDialog')}
                    className="admin-article-dialog"
                >
                    <DialogHeader>
                        <DialogTitle>
                            {t('editor.videoDialog.title')}
                        </DialogTitle>
                        <DialogDescription>
                            {t('editor.videoDialog.description')}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-3">
                        <Label htmlFor={videoUrlInputId}>
                            {t('editor.videoDialog.url')}
                        </Label>
                        <Input
                            id={videoUrlInputId}
                            type="url"
                            value={videoUrl}
                            placeholder="https://youtu.be/..."
                            disabled={resolvingVideo}
                            onChange={(event) =>
                                setVideoUrl(event.currentTarget.value)
                            }
                            aria-invalid={Boolean(videoError)}
                            aria-describedby={
                                videoError ? videoErrorId : undefined
                            }
                        />
                        <Label htmlFor={videoCaptionInputId}>
                            {t('editor.videoDialog.caption')}
                        </Label>
                        <Input
                            id={videoCaptionInputId}
                            value={videoCaption}
                            disabled={resolvingVideo}
                            onChange={(event) =>
                                setVideoCaption(event.currentTarget.value)
                            }
                        />
                        {videoError && (
                            <p
                                id={videoErrorId}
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
                            variant="outline"
                            disabled={resolvingVideo}
                            onClick={() => setVideoDialogOpen(false)}
                        >
                            {t('common.cancel')}
                        </Button>
                        <Button
                            type="button"
                            disabled={resolvingVideo}
                            onClick={() => void insertVideo()}
                        >
                            {resolvingVideo
                                ? t('editor.videoDialog.resolving')
                                : t('editor.videoDialog.insert')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog
                open={relatedDialogOpen}
                onOpenChange={setRelatedDialogOpen}
            >
                <DialogContent
                    closeLabel={t('editor.closeDialog')}
                    className="admin-article-dialog"
                >
                    <DialogHeader>
                        <DialogTitle>
                            {t('editor.relatedDialog.title')}
                        </DialogTitle>
                        <DialogDescription>
                            {t('editor.relatedDialog.description')}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-3">
                        <Label htmlFor={relatedIdInputId}>
                            {t('editor.relatedDialog.articleId')}
                        </Label>
                        <Input
                            id={relatedIdInputId}
                            type="number"
                            min={1}
                            step={1}
                            required
                            value={relatedArticleId}
                            onChange={(event) =>
                                setRelatedArticleId(event.currentTarget.value)
                            }
                        />
                        <Label htmlFor={relatedTitleInputId}>
                            {t('editor.relatedDialog.articleTitle')}
                        </Label>
                        <Input
                            id={relatedTitleInputId}
                            value={relatedTitle}
                            required
                            onChange={(event) =>
                                setRelatedTitle(event.currentTarget.value)
                            }
                        />
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setRelatedDialogOpen(false)}
                        >
                            {t('common.cancel')}
                        </Button>
                        <Button
                            type="button"
                            disabled={
                                !Number.isInteger(Number(relatedArticleId)) ||
                                Number(relatedArticleId) < 1 ||
                                relatedTitle.trim() === ''
                            }
                            onClick={insertRelatedLink}
                        >
                            {t('editor.relatedDialog.insert')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
