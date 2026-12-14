import { afterEach, describe, expect, it } from 'vitest';
import { Editor } from '@tiptap/core';
import {
    createArticleEditorExtensions,
    normalizeLinkHref,
} from '@/components/editor/article-editor';

let editor: Editor | null = null;

afterEach(() => {
    editor?.destroy();
    editor = null;
});

function createEditor(): Editor {
    editor = new Editor({
        extensions: createArticleEditorExtensions('Article text'),
        content: {
            type: 'doc',
            content: [
                {
                    type: 'paragraph',
                    content: [{ type: 'text', text: 'Article text' }],
                },
            ],
        },
    });

    return editor;
}

describe('article editor commands', () => {
    it('applies configured heading, list, and quote commands to content', () => {
        const instance = createEditor();

        expect(instance.commands.toggleHeading({ level: 2 })).toBe(true);
        expect(instance.getJSON().content?.[0]?.type).toBe('heading');
        instance.destroy();

        const listEditor = createEditor();
        expect(listEditor.commands.toggleBulletList()).toBe(true);
        expect(listEditor.getJSON().content?.[0]?.type).toBe('bulletList');
        listEditor.destroy();

        const quoteEditor = createEditor();
        expect(quoteEditor.commands.toggleBlockquote()).toBe(true);
        expect(quoteEditor.getJSON().content?.[0]?.type).toBe('blockquote');
    });
});

describe('normalizeLinkHref', () => {
    it('normalizes bare domains and preserves supported protocols', () => {
        expect(normalizeLinkHref('example.com/story')).toBe(
            'https://example.com/story',
        );
        expect(normalizeLinkHref('mailto:desk@example.com')).toBe(
            'mailto:desk@example.com',
        );
        expect(normalizeLinkHref('http://example.com')).toBe(
            'http://example.com',
        );
    });

    it('rejects unsafe protocols and relative paths', () => {
        expect(normalizeLinkHref('javascript:alert(1)')).toBeNull();
        expect(normalizeLinkHref('/relative/path')).toBeNull();
        expect(normalizeLinkHref('//example.com')).toBeNull();
    });
});
