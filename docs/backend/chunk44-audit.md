# Chunk 44 — TipTap toolbar audit (pre-fix)

## Scope and method

This audit was completed before changing the editor, server schema, or public
renderer. It combines the owner's reported behavior with source and installed
package inspection. The article-create URL redirected to staff login in the
integrated browser, so clicking the editor controls and inspecting the editor's
browser console was not possible without staff access. The login page console
showed a React `createRoot()` warning; it did not load TipTap and therefore
cannot establish whether the article screen emits duplicate-extension warnings.

Installed `@tiptap/core`, `@tiptap/react`, and the separately configured
extensions are v3.35.2. The project does not install `@tiptap/starter-kit`;
`article-editor.tsx` registers individual extensions, so StarterKit overlap is
not the cause. The installed v3 declaration files confirm `toggleHeading`,
`toggleBulletList`, `toggleOrderedList`, `toggleBlockquote`, `setLink`,
`unsetLink`, and `useEditorState`. The v3 `ListItem` package supplies Tab and
Shift+Tab list-item shortcuts; the configured `ListItem` is therefore enough
for indent/outdent. No code or test files were changed during this audit.

## Button-by-button findings

| Button          | Extension/command                                                                                                                                                         | State, focus, and presentation                                                                                                                                                                                                                                                                                                                      | Diagnosis                                                                                                                                      |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Bold            | `Bold` is registered and `toggleBold()` is correct.                                                                                                                       | No active state, `aria-pressed`, tooltip, or mouse-down focus preservation. The owner reports the formatting itself works.                                                                                                                                                                                                                          | Command layer works; state/accessibility and localization are incomplete.                                                                      |
| Italic          | `Italic` is registered and `toggleItalic()` is correct.                                                                                                                   | Same toolbar/state/focus issues as Bold. The owner reports the formatting itself works.                                                                                                                                                                                                                                                             | Command layer works; state/accessibility and localization are incomplete.                                                                      |
| H2              | `Heading.configure({ levels: [2, 3, 4] })` is registered; `toggleHeading({ level: 2 })` is valid in v3.                                                                   | Editor content has no heading styles, no reactive active state, and the click does not prevent mouse-down focus loss.                                                                                                                                                                                                                               | Command is registered; the principal visible failure is missing editor typography. Selection preservation is also fragile.                     |
| H3              | Same Heading extension; valid level 3 command.                                                                                                                            | Same missing editor typography and non-reactive state.                                                                                                                                                                                                                                                                                              | Same as H2.                                                                                                                                    |
| H4              | Same Heading extension; valid level 4 command.                                                                                                                            | Same missing editor typography and non-reactive state.                                                                                                                                                                                                                                                                                              | Same as H2.                                                                                                                                    |
| Bullet list     | `BulletList` and `ListItem` are registered; `toggleBulletList()` is valid. The installed v3 list package provides `- ` input rules and list-item Tab/Shift+Tab shortcuts. | No list styles in the editor, no active state, and no mouse-down selection preservation.                                                                                                                                                                                                                                                            | Command/keymap exist; the editor's reset styles make the list appear unformatted and state feedback is absent.                                 |
| Ordered list    | `OrderedList` and `ListItem` are registered; `toggleOrderedList()` is valid. The installed v3 package provides `1. ` input rules and the Mod+Shift+7 shortcut.            | No editor list styles or reactive active state; no mouse-down selection preservation.                                                                                                                                                                                                                                                               | Same as bullet list.                                                                                                                           |
| Quote           | `Blockquote` is registered; `toggleBlockquote()` is valid. The installed v3 extension also provides `> ` input and Mod+Shift+B.                                           | The editor has no blockquote style or active state; toolbar click does not preserve focus on mouse-down.                                                                                                                                                                                                                                            | Command/input rule exist; the editor's lack of quote styling makes the result hard to see.                                                     |
| Link            | `Link` is registered and the `setLink()` command is used with the safe-URI callback.                                                                                      | Uses `window.prompt`, disables the button for a collapsed selection, has no remove-link action, no mouse-down selection preservation, and rejects bare domains instead of normalizing them. It also permits relative paths in its client helper although `TipTapSchema` requires `http`, `https`, or `mailto`, so a relative link can fail on save. | Link marking works only for selected text; dialog, insertion-at-cursor, normalization, removal, and client/server URL consistency are missing. |
| Image           | Custom `image` node and image-only `MediaPicker` are registered; selection inserts the node with media metadata.                                                          | Opens the existing picker, but the button does not explicitly preserve editor focus/selection. Labels and picker-related editor text are hard-coded.                                                                                                                                                                                                | The insertion path and media-type gate exist; focus/localization/accessibility are incomplete.                                                 |
| Video           | Custom `videoEmbed` node and resolver dialog are registered; submission resolves the URL and inserts the node.                                                            | Dialog has hard-coded Bangla labels/errors and no localized tooltip; the toolbar click does not explicitly preserve focus/selection.                                                                                                                                                                                                                | Resolver/insertion path exists; localization and focus handling are incomplete.                                                                |
| Related article | Custom inline `relatedLink` node and ID/title dialog are registered.                                                                                                      | The dialog asks for a manually entered ID/title rather than searching. Node output and labels include hard-coded Bangla; no reactive toolbar state or focus preservation.                                                                                                                                                                           | Insert path exists, but it does not offer a search picker and is not language-aware.                                                           |
| Undo            | `History` is registered; `editor.can().undo()` and `undo()` are used. In TipTap v3 `History` aliases the `UndoRedo` extension.                                            | Disabled state is read during ordinary React renders; selection/history-only transactions are not subscribed to reactively. No focus preservation.                                                                                                                                                                                                  | History command exists; enabled state can become stale.                                                                                        |
| Redo            | Same History registration; `can().redo()` and `redo()` are used.                                                                                                          | Same state/focus issue as Undo.                                                                                                                                                                                                                                                                                                                     | History command exists; enabled state can become stale.                                                                                        |

All current toolbar buttons already use `type="button"`, so they do not submit
the containing article form. The toolbar uses fixed outline styling and has no
pressed/active styling. It wraps, but does not horizontally scroll.

## Extension registration and keyboard behavior

The explicit extension list contains unique names: document, paragraph, text,
heading, bold, italic, link, bulletList, orderedList, listItem, blockquote,
hardBreak, history, placeholder, image, videoEmbed, and relatedLink. No
StarterKit is installed or registered. Source inspection found no duplicate
extension registration. Runtime duplicate-warning status on the article page
could not be confirmed because the browser was redirected to login.

The installed v3 extension source confirms heading Mod+Alt+2/3/4, bullet-list
Mod+Shift+8, ordered-list Mod+Shift+7, blockquote Mod+Shift+B, and list-item
Tab/Shift+Tab. Bold and italic also provide Mod+B and Mod+I. Their corresponding
input rules are supplied by these individual extensions. History is configured
for undo/redo. Thus the reported toolbar problems are not explained by missing
heading/list/quote/history extensions or incorrect command names.

## Styling, persistence, and renderer

- `resources/css/app.css` styles `.article-body` only. It has public heading,
  list, link, and quote rules, but the editor's ProseMirror element receives
  only `min-h-80 px-4 py-3 outline-none`. Tailwind preflight resets heading,
  list, and blockquote defaults, so editor formatting has little or no visible
  distinction. There is no editor focus ring.
- `TipTapSchema` already accepts heading levels 2–4, bullet and ordered lists
  (including integer `start` and optional string `type`), list items,
  blockquotes, hard breaks, paragraphs, text, bold/italic/link marks, images,
  video embeds, and related links. It rejects unknown nodes, marks, and
  attributes, and rejects unsafe link protocols. Underline is not in the
  article schema or article toolbar, so it must not be added to the article
  toolbar without changing the schema. `NoticeStripSchema` remains separate.
- `ArticleContentRequest` validates the body through `TipTapSchema` and checks
  image/video references; `ArticleDataBuilder` validates again and returns the
  body unchanged for persistence. It also computes `body_plain_text`.
- `TipTapPlainText` recursively visits headings, list items, nested lists,
  blockquotes, and hard breaks, joining block/list boundaries with newlines.
  Existing unit coverage validates a fixture with H2 and an ordered list, but
  does not exercise all requested structures through a direct-post request.
- `ArticleBody` already renders H2–H4, nested bullet/ordered lists (including
  `start`), list items, blockquotes, hard breaks, links, images, video embeds,
  and related links without TipTap or `dangerouslySetInnerHTML`; unknown nodes
  are skipped. It does not render `horizontalRule`. Its link renderer always
  uses `target="_blank"`, including mailto/internal links, and does not include
  `noreferrer` in `rel`. Public CSS is present but does not define every
  paragraph/list-item/nested-list/media/related-link style requested.
- The same `ArticleBody` is used by public article pages, the admin article
  show page, and public static pages. `ArticleEditor` is used by the article
  form and the static-page settings editor. Corrections use textareas, not this
  editor. The notice-strip editor is independent, with its own one-paragraph
  schema and bold/italic/underline/link toolbar.

## Localization inventory and root cause summary

`article-editor.tsx` hard-codes Bangla in toolbar and dialog labels, ARIA labels,
the default placeholder, video errors/status text, related-link text, and word
count. It contains the only `window.prompt` call in the editor. The settings
page passes a translated placeholder, but the article form uses the hard-coded
default; switching admin locale therefore does not translate the editor UI.

**Primary cause:** formatting extensions and commands for headings, lists,
quotes, and history are present. The editor lacks styles and reactive toolbar
state, so valid formatting is visually indistinguishable and does not show
active status. Missing selection-preserving mouse-down handling makes toolbar
commands fragile. Link behavior has additional functional gaps (`prompt`,
no collapsed-cursor insertion/removal, no bare-domain normalization, and a
client/server URL-policy mismatch). Image/video/related insertion mechanisms
exist but share the selection and localization/accessibility defects.

## Post-fix outcome

- Replaced the inline toolbar with a localized TipTap v3 toolbar that reacts to
  editor state, preserves selection on mouse down, and exposes formatting state
  accessibly. Existing heading/list/quote/history extensions remain in use.
- Link creation now uses an in-app dialog, inserts at a collapsed cursor,
  supports editing/removal, normalizes bare domains to HTTPS, and rejects
  unsafe or relative URLs before they can conflict with the server schema.
- Image, video, and related-article insertion restore the saved editor
  selection. Dialogs, validation, placeholders, word count, and toolbar labels
  have English/Bangla translations.
- The editor and public renderer now share rich-text typography. The public
  renderer remains React-based and allow-listed; external-link attributes were
  hardened without changing the existing non-whitelisted `nofollow` rule.
- Invalid initial editor content falls back visibly to an empty document.
  Rich-text persistence/plain-text extraction, toolbar commands, URL
  normalization, and public rendering now have regression coverage.
- `php artisan test`, `composer lint`, `composer types:check`,
  `npm run check`, `npm run types:check`, `npm run test`, and
  `npm run build:ssr` pass. The PHPStan turbo-extension and optimized-font
  `fontaine` messages are non-fatal environment/package-optional warnings.

The editor could not be manually exercised in the integrated browser because
the route redirected to staff login; final verification therefore includes
headless command tests, component renderer tests, server persistence tests,
type/lint checks, and successful client/SSR builds.
