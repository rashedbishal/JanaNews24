import { useEffect, useRef, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import { Mark, mergeAttributes, type JSONContent } from '@tiptap/core';
import { Bold } from '@tiptap/extension-bold';
import { Document } from '@tiptap/extension-document';
import { History } from '@tiptap/extension-history';
import { Italic } from '@tiptap/extension-italic';
import { Link } from '@tiptap/extension-link';
import { Paragraph } from '@tiptap/extension-paragraph';
import { Placeholder } from '@tiptap/extension-placeholder';
import { Text } from '@tiptap/extension-text';
import {
    Bold as BoldIcon,
    Italic as ItalicIcon,
    Link2,
    Underline as UnderlineIcon,
} from 'lucide-react';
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
import { useT } from '@/i18n';
import type {
    NoticeStripDocument,
    NoticeStripMark,
    NoticeStripTextNode,
} from '@/types/public';

type Props = {
    value: NoticeStripDocument;
    onChange: (content: NoticeStripDocument) => void;
    error?: string;
};

const NoticeDocument = Document.extend({ content: 'paragraph' });
const Underline = Mark.create({
    name: 'underline',
    parseHTML() {
        return [{ tag: 'u' }];
    },
    renderHTML({ HTMLAttributes }) {
        return ['u', mergeAttributes(HTMLAttributes), 0];
    },
});

function isSafeNoticeLink(href: string): boolean {
    const url = href.trim();
    const hasControlCharacters = url.split('').some((character) => {
        const code = character.charCodeAt(0);

        return code <= 0x20 || code === 0x7f;
    });

    if (url === '' || hasControlCharacters) {
        return false;
    }

    try {
        return ['http:', 'https:', 'mailto:'].includes(new URL(url).protocol);
    } catch {
        return false;
    }
}

function escapeHtml(value: string): string {
    return value
        .replaceAll('&', '&amp;')
        .replaceAll('"', '&quot;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;');
}

function sanitizePastedNode(node: Node): string {
    if (node.nodeType === Node.TEXT_NODE) {
        return escapeHtml(node.textContent ?? '');
    }

    if (node.nodeType !== Node.ELEMENT_NODE) {
        return '';
    }

    const element = node as Element;
    const tag = element.tagName.toLowerCase();

    if (
        ['script', 'style', 'iframe', 'object', 'embed', 'img', 'svg'].includes(
            tag,
        )
    ) {
        return '';
    }

    const children = Array.from(element.childNodes)
        .map(sanitizePastedNode)
        .join('');

    if (tag === 'br') {
        return ' ';
    }

    if (tag === 'b' || tag === 'strong') {
        return `<strong>${children}</strong>`;
    }

    if (tag === 'i' || tag === 'em') {
        return `<em>${children}</em>`;
    }

    if (tag === 'u') {
        return `<u>${children}</u>`;
    }

    if (tag === 'a') {
        const href = element.getAttribute('href') ?? '';

        return isSafeNoticeLink(href)
            ? `<a href="${escapeHtml(href)}">${children}</a>`
            : children;
    }

    const isBlock = [
        'address',
        'article',
        'blockquote',
        'div',
        'h1',
        'h2',
        'h3',
        'h4',
        'li',
        'ol',
        'p',
        'section',
        'ul',
    ].includes(tag);

    return isBlock ? ` ${children} ` : children;
}

function sanitizePastedHtml(html: string): string {
    const parsed = new DOMParser().parseFromString(html, 'text/html');

    return Array.from(parsed.body.childNodes).map(sanitizePastedNode).join('');
}

function noticeDocumentFromTipTap(content: JSONContent): NoticeStripDocument {
    const paragraph = content.content?.[0];

    if (content.type !== 'doc' || paragraph?.type !== 'paragraph') {
        throw new Error('The notice editor produced an invalid document.');
    }

    const textNodes: NoticeStripTextNode[] = (paragraph.content ?? []).map(
        (node) => {
            if (node.type !== 'text' || typeof node.text !== 'string') {
                throw new Error('The notice editor produced a non-text node.');
            }

            const marks: NoticeStripMark[] = (node.marks ?? []).map((mark) => {
                if (
                    mark.type === 'link' &&
                    typeof mark.attrs?.href === 'string'
                ) {
                    return { type: 'link', attrs: { href: mark.attrs.href } };
                }

                if (
                    mark.type === 'bold' ||
                    mark.type === 'italic' ||
                    mark.type === 'underline'
                ) {
                    return { type: mark.type };
                }

                throw new Error(
                    'The notice editor produced an unsupported mark.',
                );
            });

            return marks.length > 0
                ? { type: 'text', text: node.text, marks }
                : { type: 'text', text: node.text };
        },
    );

    return {
        type: 'doc',
        content: [{ type: 'paragraph', content: textNodes }],
    };
}

export function NoticeStripEditor({ value, onChange, error }: Props) {
    const { t } = useT();
    const [characterCount, setCharacterCount] = useState(0);
    const [linkDialogOpen, setLinkDialogOpen] = useState(false);
    const [linkHref, setLinkHref] = useState('');
    const [linkError, setLinkError] = useState<string | null>(null);
    const selection = useRef<{ from: number; to: number } | null>(null);
    const onChangeRef = useRef(onChange);
    onChangeRef.current = onChange;

    const editor = useEditor(
        {
            extensions: [
                NoticeDocument,
                Paragraph,
                Text,
                Bold,
                Italic,
                Underline,
                Link.configure({
                    autolink: false,
                    linkOnPaste: false,
                    openOnClick: false,
                    HTMLAttributes: {
                        target: '_blank',
                        rel: 'noopener noreferrer',
                    },
                    isAllowedUri: (url, { defaultValidate }) =>
                        isSafeNoticeLink(url) && defaultValidate(url),
                }),
                History,
                Placeholder.configure({
                    placeholder: t('noticeStrips.message'),
                }),
            ],
            content: value,
            immediatelyRender: false,
            editorProps: {
                attributes: {
                    id: 'notice-message',
                    class: 'min-h-24 px-3 py-2 text-sm outline-none',
                    'aria-label': t('noticeStrips.message'),
                    spellcheck: 'true',
                },
                transformPastedHTML: sanitizePastedHtml,
                handleKeyDown: (_view, event) => {
                    if (event.key === 'Enter') {
                        event.preventDefault();

                        return true;
                    }

                    return false;
                },
            },
            onCreate: ({ editor: currentEditor }) => {
                setCharacterCount(Array.from(currentEditor.getText()).length);
            },
            onUpdate: ({ editor: currentEditor }) => {
                setCharacterCount(Array.from(currentEditor.getText()).length);
                onChangeRef.current(
                    noticeDocumentFromTipTap(currentEditor.getJSON()),
                );
            },
        },
        [],
    );

    useEffect(() => {
        if (
            editor &&
            JSON.stringify(editor.getJSON()) !== JSON.stringify(value)
        ) {
            editor.commands.setContent(value, { emitUpdate: false });
        }
    }, [editor, value]);

    function openLinkDialog(): void {
        if (!editor) {
            return;
        }

        const { from, to } = editor.state.selection;
        selection.current = { from, to };
        const currentHref = editor.getAttributes('link').href;
        setLinkHref(typeof currentHref === 'string' ? currentHref : '');
        setLinkError(null);
        setLinkDialogOpen(true);
    }

    function applyLink(): void {
        if (!editor || !isSafeNoticeLink(linkHref)) {
            setLinkError(t('noticeStrips.invalidLink'));

            return;
        }

        const range = selection.current;
        let command = editor.chain().focus();

        if (range) {
            command = command.setTextSelection(range);
        }

        command.setLink({ href: linkHref.trim() }).run();
        setLinkDialogOpen(false);
    }

    return (
        <div data-admin-notice-editor className="space-y-2">
            <div className="flex flex-wrap items-center gap-1 rounded-t-md border border-b-0 bg-muted/40 p-1">
                <Button
                    type="button"
                    size="icon"
                    variant={editor?.isActive('bold') ? 'secondary' : 'ghost'}
                    aria-label={t('noticeStrips.bold')}
                    aria-pressed={editor?.isActive('bold') ?? false}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => editor?.chain().focus().toggleBold().run()}
                >
                    <BoldIcon aria-hidden="true" />
                </Button>
                <Button
                    type="button"
                    size="icon"
                    variant={editor?.isActive('italic') ? 'secondary' : 'ghost'}
                    aria-label={t('noticeStrips.italic')}
                    aria-pressed={editor?.isActive('italic') ?? false}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => editor?.chain().focus().toggleItalic().run()}
                >
                    <ItalicIcon aria-hidden="true" />
                </Button>
                <Button
                    type="button"
                    size="icon"
                    variant={
                        editor?.isActive('underline') ? 'secondary' : 'ghost'
                    }
                    aria-label={t('noticeStrips.underline')}
                    aria-pressed={editor?.isActive('underline') ?? false}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() =>
                        editor?.chain().focus().toggleMark('underline').run()
                    }
                >
                    <UnderlineIcon aria-hidden="true" />
                </Button>
                <Button
                    type="button"
                    size="icon"
                    variant={editor?.isActive('link') ? 'secondary' : 'ghost'}
                    aria-label={t('noticeStrips.link')}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={openLinkDialog}
                >
                    <Link2 aria-hidden="true" />
                </Button>
                {editor?.isActive('link') && (
                    <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => editor.chain().focus().unsetLink().run()}
                    >
                        {t('noticeStrips.removeLink')}
                    </Button>
                )}
            </div>
            <div
                className={`rounded-b-md border focus-within:ring-[3px] focus-within:ring-ring/50 ${error ? 'border-destructive' : 'focus-within:border-ring'}`}
                aria-invalid={Boolean(error)}
            >
                <EditorContent editor={editor} />
            </div>
            {error && (
                <p role="alert" className="text-sm text-destructive">
                    {error}
                </p>
            )}
            <p
                className="text-right text-xs text-muted-foreground"
                aria-live="polite"
            >
                {t('noticeStrips.characters', { count: characterCount })}
            </p>
            <Dialog open={linkDialogOpen} onOpenChange={setLinkDialogOpen}>
                <DialogContent closeLabel={t('common.close')}>
                    <DialogHeader>
                        <DialogTitle>{t('noticeStrips.link')}</DialogTitle>
                        <DialogDescription>
                            {t('noticeStrips.linkDescription')}
                        </DialogDescription>
                    </DialogHeader>
                    <label className="grid gap-2 text-sm font-medium">
                        {t('noticeStrips.linkUrl')}
                        <Input
                            type="url"
                            value={linkHref}
                            placeholder={t('noticeStrips.linkPlaceholder')}
                            onChange={(event) => {
                                setLinkHref(event.currentTarget.value);
                                setLinkError(null);
                            }}
                            aria-invalid={Boolean(linkError)}
                        />
                    </label>
                    {linkError && (
                        <p role="alert" className="text-sm text-destructive">
                            {linkError}
                        </p>
                    )}
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setLinkDialogOpen(false)}
                        >
                            {t('common.cancel')}
                        </Button>
                        <Button type="button" onClick={applyLink}>
                            {t('noticeStrips.applyLink')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
