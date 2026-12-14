import type { ReactNode } from 'react';
import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';
import {
    Bold,
    Heading2,
    Heading3,
    Heading4,
    Image,
    Italic,
    Link2,
    List,
    ListOrdered,
    Quote,
    Redo2,
    Unlink,
    Undo2,
    Video,
    type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useT, type TranslationKey } from '@/i18n';

type Props = {
    editor: Editor | null;
    onLink: () => void;
    onImage: () => void;
    onVideo: () => void;
    onRelated: () => void;
};

type ButtonDefinition = {
    id: string;
    icon: LucideIcon;
    labelKey: TranslationKey;
    command: () => void;
    isActive: boolean;
    canRun: boolean;
    isToggle?: boolean;
};

type ToolbarGroup = {
    id: string;
    labelKey: TranslationKey;
    buttons: ButtonDefinition[];
};

const emptyState = {
    bold: { isActive: false, canRun: false },
    italic: { isActive: false, canRun: false },
    heading2: { isActive: false, canRun: false },
    heading3: { isActive: false, canRun: false },
    heading4: { isActive: false, canRun: false },
    bulletList: { isActive: false, canRun: false },
    orderedList: { isActive: false, canRun: false },
    blockquote: { isActive: false, canRun: false },
    link: false,
    canUndo: false,
    canRedo: false,
};

export function EditorToolbar({
    editor,
    onLink,
    onImage,
    onVideo,
    onRelated,
}: Props) {
    const { t } = useT();
    const state = useEditorState({
        editor,
        selector: ({ editor: currentEditor }) => {
            if (!currentEditor) {
                return null;
            }

            return {
                bold: {
                    isActive: currentEditor.isActive('bold'),
                    canRun: currentEditor.can().toggleBold(),
                },
                italic: {
                    isActive: currentEditor.isActive('italic'),
                    canRun: currentEditor.can().toggleItalic(),
                },
                heading2: {
                    isActive: currentEditor.isActive('heading', { level: 2 }),
                    canRun: currentEditor.can().toggleHeading({ level: 2 }),
                },
                heading3: {
                    isActive: currentEditor.isActive('heading', { level: 3 }),
                    canRun: currentEditor.can().toggleHeading({ level: 3 }),
                },
                heading4: {
                    isActive: currentEditor.isActive('heading', { level: 4 }),
                    canRun: currentEditor.can().toggleHeading({ level: 4 }),
                },
                bulletList: {
                    isActive: currentEditor.isActive('bulletList'),
                    canRun: currentEditor.can().toggleBulletList(),
                },
                orderedList: {
                    isActive: currentEditor.isActive('orderedList'),
                    canRun: currentEditor.can().toggleOrderedList(),
                },
                blockquote: {
                    isActive: currentEditor.isActive('blockquote'),
                    canRun: currentEditor.can().toggleBlockquote(),
                },
                link: currentEditor.isActive('link'),
                canUndo: currentEditor.can().undo(),
                canRedo: currentEditor.can().redo(),
            };
        },
    });
    const currentState = state ?? emptyState;

    const button = (definition: ButtonDefinition): ReactNode => (
        <Button
            key={definition.id}
            type="button"
            size="sm"
            variant={definition.isActive ? 'secondary' : 'ghost'}
            className="shrink-0"
            title={t(definition.labelKey)}
            aria-label={t(definition.labelKey)}
            aria-pressed={definition.isToggle ? definition.isActive : undefined}
            disabled={!editor || !definition.canRun}
            onMouseDown={(event) => event.preventDefault()}
            onClick={definition.command}
        >
            <definition.icon aria-hidden="true" />
            <span>{t(definition.labelKey)}</span>
        </Button>
    );

    const groups: ToolbarGroup[] = [
        {
            id: 'text',
            labelKey: 'editor.group.text',
            buttons: [
                {
                    id: 'bold',
                    icon: Bold,
                    labelKey: 'editor.bold',
                    command: () => editor?.chain().focus().toggleBold().run(),
                    isToggle: true,
                    ...currentState.bold,
                },
                {
                    id: 'italic',
                    icon: Italic,
                    labelKey: 'editor.italic',
                    command: () => editor?.chain().focus().toggleItalic().run(),
                    isToggle: true,
                    ...currentState.italic,
                },
            ],
        },
        {
            id: 'headings',
            labelKey: 'editor.group.headings',
            buttons: [
                {
                    id: 'heading2',
                    icon: Heading2,
                    labelKey: 'editor.heading2',
                    command: () =>
                        editor
                            ?.chain()
                            .focus()
                            .toggleHeading({ level: 2 })
                            .run(),
                    isToggle: true,
                    ...currentState.heading2,
                },
                {
                    id: 'heading3',
                    icon: Heading3,
                    labelKey: 'editor.heading3',
                    command: () =>
                        editor
                            ?.chain()
                            .focus()
                            .toggleHeading({ level: 3 })
                            .run(),
                    isToggle: true,
                    ...currentState.heading3,
                },
                {
                    id: 'heading4',
                    icon: Heading4,
                    labelKey: 'editor.heading4',
                    command: () =>
                        editor
                            ?.chain()
                            .focus()
                            .toggleHeading({ level: 4 })
                            .run(),
                    isToggle: true,
                    ...currentState.heading4,
                },
            ],
        },
        {
            id: 'lists',
            labelKey: 'editor.group.lists',
            buttons: [
                {
                    id: 'bullet-list',
                    icon: List,
                    labelKey: 'editor.bulletList',
                    command: () =>
                        editor?.chain().focus().toggleBulletList().run(),
                    isToggle: true,
                    ...currentState.bulletList,
                },
                {
                    id: 'ordered-list',
                    icon: ListOrdered,
                    labelKey: 'editor.orderedList',
                    command: () =>
                        editor?.chain().focus().toggleOrderedList().run(),
                    isToggle: true,
                    ...currentState.orderedList,
                },
            ],
        },
        {
            id: 'quote',
            labelKey: 'editor.group.quote',
            buttons: [
                {
                    id: 'blockquote',
                    icon: Quote,
                    labelKey: 'editor.quote',
                    command: () =>
                        editor?.chain().focus().toggleBlockquote().run(),
                    isToggle: true,
                    ...currentState.blockquote,
                },
            ],
        },
        {
            id: 'links',
            labelKey: 'editor.group.links',
            buttons: [
                {
                    id: 'link',
                    icon: Link2,
                    labelKey: 'editor.link',
                    command: onLink,
                    isActive: currentState.link,
                    canRun: editor !== null,
                },
                ...(currentState.link
                    ? [
                          {
                              id: 'unlink',
                              icon: Unlink,
                              labelKey: 'editor.unlink',
                              command: () =>
                                  editor
                                      ?.chain()
                                      .focus()
                                      .extendMarkRange('link')
                                      .unsetLink()
                                      .run(),
                              isActive: false,
                              canRun: true,
                          } satisfies ButtonDefinition,
                      ]
                    : []),
            ],
        },
        {
            id: 'media',
            labelKey: 'editor.group.media',
            buttons: [
                {
                    id: 'image',
                    icon: Image,
                    labelKey: 'editor.image',
                    command: onImage,
                    isActive: false,
                    canRun: editor !== null,
                },
                {
                    id: 'video',
                    icon: Video,
                    labelKey: 'editor.video',
                    command: onVideo,
                    isActive: false,
                    canRun: editor !== null,
                },
                {
                    id: 'related',
                    icon: Link2,
                    labelKey: 'editor.related',
                    command: onRelated,
                    isActive: false,
                    canRun: editor !== null,
                },
            ],
        },
        {
            id: 'history',
            labelKey: 'editor.group.history',
            buttons: [
                {
                    id: 'undo',
                    icon: Undo2,
                    labelKey: 'editor.undo',
                    command: () => editor?.chain().focus().undo().run(),
                    isActive: false,
                    canRun: currentState.canUndo,
                },
                {
                    id: 'redo',
                    icon: Redo2,
                    labelKey: 'editor.redo',
                    command: () => editor?.chain().focus().redo().run(),
                    isActive: false,
                    canRun: currentState.canRedo,
                },
            ],
        },
    ];

    return (
        <div
            role="toolbar"
            aria-label={t('editor.toolbar')}
            aria-orientation="horizontal"
            className="flex max-w-full flex-wrap gap-1 overflow-x-auto border-b bg-muted/40 p-2"
        >
            {groups.map((group, index) => (
                <div key={group.id} className="contents">
                    {index > 0 && (
                        <span
                            role="separator"
                            aria-orientation="vertical"
                            className="mx-1 my-1 h-8 w-px shrink-0 bg-border"
                        />
                    )}
                    <div
                        role="group"
                        aria-label={t(group.labelKey)}
                        className="flex flex-wrap gap-1"
                    >
                        {group.buttons.map(button)}
                    </div>
                </div>
            ))}
        </div>
    );
}
