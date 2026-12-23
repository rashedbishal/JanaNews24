# Chunk 60 — R2 Articles audit

## Inputs and scope

- `CLAUDE.md` is absent from the repository. Project instructions are in
  [`Antigravity.md`](../../Antigravity.md).
- The requested
  `docs/ui-redesign/reference/marketing-dashboard.png` is absent. The supplied
  marketing dashboard screenshot was used alongside
  [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md); no replacement asset was copied into
  the repository.
- Article states and direct-posting constraints follow the current-model notes
  in [`docs/backend/ARCHITECTURE.md`](../backend/ARCHITECTURE.md), not its
  explicitly historical review-workflow sections.
- Scope is visual-only for the authenticated admin article index, show page,
  create/edit form and their existing dialogs. Public article rendering,
  routes, translations, permissions, validation, form logic, editor schema and
  unsaved-change behavior are outside the change.

## Existing screens and states

| Screen                          | Existing states and conditional content                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Articles index                  | `active` and `deleted` views. The Deleted tab is shown only when `canDelete`; there are no separate Scheduled/Live/Archived tabs. Active rows can be `scheduled`, `published` or `archived`; the status select filters these states. Filters include mine/all scope (All only when permitted), status, category, creator, date-from/date-to and search. Sort keys are title, public date, go-live date, updated date and created date. Pagination is provided by the server paginator. The same empty-state component is used for any empty result; there is no distinct filtered-empty state.                       |
| Index row actions               | Active archived rows can show Delete only with permission; deleted-view rows show Restore. Other active rows have no row action. Links vary by edit permission. Mobile is already a stacked card/list layout; the desktop table is inside its own horizontal-overflow container.                                                                                                                                                                                                                                                                                                                                     |
| Article show                    | Existing article lifecycle states are scheduled, published and archived; soft-deleted articles are listed in Deleted and are not an ordinary show state. The header has Edit when permitted, Correct when permitted, Delete for archived articles with permission, and a status pill. The publication panel conditionally shows go-live time, Post now for scheduled articles, and Archive when permitted; it can also show an error and processing/disabled buttons. Article metadata, content, and optional sponsored label are shown. Corrections are rendered only when present; their form is permission-gated. |
| Article create/edit             | Create permits `published` or `scheduled`. Edit status is shown as a badge for ordinary edits; archived edits prepare a repost as published or scheduled. Existing fields include title, slug, subtitle, summary, TipTap body, publication status/date/go-live, comments, priority, categories, tags, optional bylines, featured image/caption/credit, attachments, locations, SEO fields and sponsorship. The current posting control is a select, not a segmented Post now/Schedule control.                                                                                                                       |
| Form state                      | Empty/default, dirty/saved, processing, per-field validation errors, article-level error, unsaved-changes alert dialog, scheduled-only go-live field, archived repost, optional location rows, optional sponsor name, and selected/unselected media/byline/category/tag controls. The desktop save controls live in the Publication section; a sticky save area appears below the `xl` breakpoint. No separate loading skeleton exists.                                                                                                                                                                              |
| Media picker                    | Existing Library/Upload tabs when upload permission is available; loading, fetch error/retry, list results, single/multiple selection, disabled confirm when nothing is selected, pagination, upload error, uploading progress/speed/cancel, and upload completion returning to Library. An empty successful library response has no dedicated empty-state message.                                                                                                                                                                                                                                                  |
| Editor dialogs                  | Existing link dialog has invalid-URL state; video dialog has invalid/resolving/error states and disabled controls while resolving; related-article dialog has empty/invalid/disabled-submit states. The editor toolbar already exposes pressed, active, disabled and undo/redo states.                                                                                                                                                                                                                                                                                                                               |
| Locations, taxonomy and bylines | Locations are cascading native division/district/upazila selects with add/remove rows and row-level errors; no separate locations picker dialog exists. Categories/tags use native select/multi-select controls. Contributors are checkboxes with selected order and an optional byline state.                                                                                                                                                                                                                                                                                                                       |
| Other dialogs                   | ConfirmDialog is used for archive, publish-now, delete and unsaved-change confirmation. Correction dialog has empty, validation-error, processing, and successful-close states.                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Shared page error               | The authenticated admin layout wraps pages in `AdminPageErrorBoundary`; a render failure shows the existing error/reload fallback. No article-only loading skeleton is rendered by the page.                                                                                                                                                                                                                                                                                                                                                                                                                         |

## Existing styling inventory

### Page structure and reusable components

- [`pages/admin/articles/index.tsx`](../../resources/js/pages/admin/articles/index.tsx)
  uses a `max-w-7xl` page with `space-y-6`, the shared PageHeader, a wrapping
  button tab row, FilterBar, and DataTable. The title cell uses `max-w-md`;
  slugs and no-byline text use small muted text. DataTable supplies responsive
  cards below `md`, a sortable table above it, hover rows, empty content,
  optional loading overlay and Pagination.
- [`pages/admin/articles/show.tsx`](../../resources/js/pages/admin/articles/show.tsx)
  uses `max-w-5xl`, bordered `rounded-lg` content and correction cards,
  `p-6`/`p-5`, a `text-3xl` title, muted metadata, and a two-column metadata
  grid at `sm`. Actions wrap in the shared PageHeader.
- [`components/admin/article-form.tsx`](../../resources/js/components/admin/article-form.tsx)
  uses an `xl` two-column grid (`minmax(0,1fr)` plus `22rem`), `space-y-5`
  card stacks, `rounded-lg border p-5` sections, nested sticky save controls,
  and `scroll-mb-40` on form controls below `xl`. SEO currently follows the
  editor in the main column.
- Article section components repeat `rounded-lg border p-5`; location rows
  and attachment rows use smaller bordered `rounded-md` containers. The
  contributor list uses `max-h-60 overflow-auto`.
- [`components/admin/filter-bar.tsx`](../../resources/js/components/admin/filter-bar.tsx)
  is a bordered flex-wrap form. On narrow screens only search is initially
  visible; other filters expand through the existing Filters button. Inputs
  use the shared semantic control styles.
- [`components/admin/data-table.tsx`](../../resources/js/components/admin/data-table.tsx)
  already keeps the desktop table in an `overflow-x-auto` wrapper and renders
  data as stacked mobile cards. Sort buttons and `aria-sort` are already
  present. Loading is supported but the article index does not pass `loading`.
- PageHeader, EmptyState, Pagination, FormField, StatusBadge and ConfirmDialog
  are shared admin components with existing semantic utility classes. Their
  public/reader counterparts are not in scope.

### Editor and dialogs

- [`components/editor/article-editor.tsx`](../../resources/js/components/editor/article-editor.tsx)
  provides the editor wrapper, content area, word count/error row, image
  picker, and link/video/related dialogs. The editor wrapper currently uses
  `rounded-lg border`; node-view images use a bordered `rounded-lg` figure.
- [`components/editor/editor-toolbar.tsx`](../../resources/js/components/editor/editor-toolbar.tsx)
  uses a wrapping, horizontally scrollable toolbar with semantic muted/border
  styles, compact buttons, separators and active/disabled states.
- [`components/admin/media-picker.tsx`](../../resources/js/components/admin/media-picker.tsx)
  uses `sm:max-w-4xl`, `max-h-[90vh]`, grid cards, aspect-video media surfaces,
  dashed upload surface, and progress controls. Its colors use semantic
  utilities.
- [`components/admin/article-correction-form.tsx`](../../resources/js/components/admin/article-correction-form.tsx)
  and ConfirmDialog rely on shared dialog, field and button primitives.

### Literal colors and shared editor rules

- No raw hex, RGB or HSL values were found in the article TypeScript/TSX
  components.
- The only non-semantic Tailwind palette utilities in the audited article
  surfaces are `text-emerald-700` on the SEO URL and `text-amber-700`,
  `dark:text-amber-400`, and `dark:text-red-400` in the shared character
  counter. These need to use the established admin tokens in R2.
- The shared [`InputError`](../../resources/js/components/input-error.tsx)
  component uses `text-red-600 dark:text-red-400`. It is also used by public
  forms, so its shared defaults must remain untouched; article-form errors can
  receive an admin-only token override through their existing class hook.
- Error, border, muted, background and control styles otherwise use semantic
  utilities such as `text-destructive`, `text-muted-foreground`, `bg-muted`,
  and `border-input`.
- `app.css` contains global `.article-body` and `.article-editor-content`
  typography rules shared with public article rendering. These global rules
  must remain unchanged; only the existing `.admin-theme` editor overrides
  may be extended.
- Existing R1 scoped selectors already style the admin canvas, cards,
  buttons, inputs, status pills, DataTable, FilterBar, dialogs/popovers,
  editor, reduced motion and responsive shell. R2 should reuse its tokens and
  keep new CSS below `.admin-theme`.

## Deliberately not added

The current UI has no lifecycle tabs/count chips, clear-filters link, empty
filtered-result variant, row-action menu, soft-delete status pill, created-by/
created-at status strip, View-on-site action, Post-again action on the show
page, segmented posting control, distinct Options card, or locations picker
dialog. R2 will not introduce these behaviors or content; existing controls
will be restyled in place.
