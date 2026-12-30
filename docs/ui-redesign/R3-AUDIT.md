# Phase R3 — media, galleries and videos audit

## Scope and constraints

This audit records the authenticated admin UI and its existing states before
visual changes. R3 restyles existing presentation only: routes, props, text and
translation keys, permissions, validation, upload/form behavior, and drag/drop
logic remain unchanged. Public rendering, including the public video facade, is
out of scope.

The shared media picker is used by the article form/editor, gallery create/edit,
external-video thumbnail editor, contributor and category forms, site-logo
settings, and login-background settings.

## Screens, components and states

| Screen or component                           | Existing states and conditional content                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Media library (`pages/admin/media/index.tsx`) | Search and type filters; image/video upload-type selection; selected file(s), no file selected, client/server validation errors, uploading percentage/speed, cancel, upload success toast, and upload failure. Upload controls depend on `canUpload`; metadata edit depends on each item's `can_edit`; delete depends on `canDelete`. The grid handles image, video and document records. Empty and filtered-empty both use the same EmptyState. No page loading skeleton, list view, item selection, usage count, duration, or dedicated missing-file state is rendered.                                                                                           |
| Media upload form and `useMediaUpload`        | One file is uploaded at a time (selected files are processed sequentially); the hook exposes one progress value, speed, error, uploading flag and cancel action, and persists a resumable chunk session. Client validation checks accepted type, size-not-zero and a maximum of 20 files. There is no persistent queue or queued/assembling/done/failed/retry row state. The page has a native progress element and a validation/error paragraph. The form is a file chooser, not a drag/drop target; there is no drag-over state.                                                                                                                                  |
| Media metadata dialog                         | Edit alt text, caption and credit; per-field character limits/counters and validation messages; save disabled while processing or when no item is being edited; close/cancel and unsaved-change tracking. This is not a read-only detail panel: dimensions, uploader, date, usage list and delete protection are not displayed in it.                                                                                                                                                                                                                                                                                                                               |
| Shared `MediaPicker` dialog                   | Library and Upload tabs; Upload appears only when the server says `can_upload`; fetch starts after a short debounce; initial loading text, retained results dimmed/disabled during page refresh, fetch error with Retry, pagination and focus handoff. Successful empty results have no dedicated empty state. Single/multiple selection uses `aria-pressed`; confirm is disabled with no selection and returns one item or an array. Upload has client validation, translated error/toast, progress/speed, cancel, and returns to Library on success. There is no type-filter control because `type` is supplied by the call site and sent to the picker endpoint. |
| Gallery index                                 | Search only; normal empty and search-filtered empty have distinct existing text. Cards show optional cover or “No cover image”, title, item count/status text, and Edit when permitted. Pagination follows nonempty/empty content. No status filter chips, row menu, loading skeleton, or status pill component exists here.                                                                                                                                                                                                                                                                                                                                        |
| Gallery create                                | Title/slug/description fields, character counters and validation errors, cover selection/no-cover message, processing submit and Cancel. The form has no status control or item grid; cover picker is single-select.                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Gallery editor                                | Status is draft/published/archived. Header actions are permission/state-dependent Publish, Archive and View public gallery. Details form is edit-permission-gated and has field errors/counters and processing save. Photos can be added when permitted; each item has an image, credit/media ID, caption form/counter/save and optional confirmed Remove. Empty photos show a dashed message. Delete gallery uses ConfirmDialog. Cover picker is single-select and Add pictures is multi-select.                                                                                                                                                                   |
| Gallery `SortableList`                        | Vertical sortable rows; pointer activation requires a 6px move and keyboard uses sortable coordinates. Handle has the translated reorder label, touch-action suppression, grab cursor and visible focus ring. Dragged row is raised, translucent and shadowed. Successful drop posts order; an error restores the prior list. There is no drag overlay, drop indicator, keyboard-reorder status style beyond the handle focus, or grid strategy.                                                                                                                                                                                                                    |
| External videos index/editor                  | URL form has idle, processing and inline validation-error states; submission resolves/saves the URL through the existing endpoint (there is no separate Resolve action or preview state). Empty list has an EmptyState; pagination exists. Video editor shows provider label, article usage count, original link, optional thumbnail, editable title/credit/caption/description with existing limits, and save processing. Remove is permission-gated; it is disabled with an explanatory title when referenced by articles, otherwise confirmed. No duration, self-hosted video rows, resolved preview card, provider icon, or loading skeleton exists.            |
| Shared confirmation dialogs and errors        | ConfirmDialog is used for media delete, gallery delete, gallery-item removal, and external-video removal. Media delete includes the translated in-use warning in the confirmation description; delete errors are surfaced through the existing toast. External-video in-use protection is disabled with its existing tooltip/title message.                                                                                                                                                                                                                                                                                                                         |
| Image and video renderers                     | `MediaImage` renders responsive WebP variants and lazy-loaded `<img>` fallback; it has no broken-image fallback tile. Its tests cover variant URLs and fallback handling. `VideoFacade` is public-only, activates an iframe from a poster/button, and must remain unchanged in R3.                                                                                                                                                                                                                                                                                                                                                                                  |

## Existing styling inventory

- Media library: upload form uses a wrapping bordered `rounded-lg` panel, grouped
  image/video buttons, visually hidden native file input, semantic muted helper
  text, and native `progress`. Results use a responsive 1/2/3/4-column grid,
  shared Card, `aspect-video` preview, `object-cover` images or a 12-size type
  icon, truncated file name, muted type/size/dimensions, and View/Details/Delete
  buttons. The metadata dialog uses stacked fields, semantic borders/errors,
  native textareas, and character counters.
- Shared picker: `admin-article-dialog`, `admin-media-picker`, 90vh max height,
  `sm:max-w-4xl`, scrollable dialog content, Library/Upload buttons, dashed
  rounded upload label, `aspect-video` tiles, selected border/ring, muted loading
  text, and inline pagination/footer. Existing admin CSS already styles the
  dialog surface, selected tiles, progress panel and disabled buttons; R3 should
  extend these selectors rather than touch shared UI primitives.
- Galleries: index uses a responsive 1/2/3-column Card grid, `aspect-video`
  covers, `rounded-lg border` form/list blocks, and plain muted status/count
  text. The create/edit forms are single-column `max-w-3xl`. Gallery item rows
  are produced by the shared `SortableList` and use `rounded-md border`,
  `bg-background`, `p-3`, `shadow-lg` while dragging, with a `size-8` handle.
- External videos: editor uses a `rounded-lg border p-4` article with a
  responsive two-column form, `size-20` thumbnail, semantic text/border/error
  classes, and shared buttons/dialogs.
- No literal hex/RGB/HSL values or nonsemantic color-palette utilities occur in
  the audited admin media, picker, gallery or external-video TSX. Existing
  admin surface, muted, border, ring, status, destructive and shadow tokens are
  available in `.admin-theme`. The public `VideoFacade` does contain slate,
  black and white palette utilities; it is intentionally excluded.

## Call sites and existing interaction coverage

The picker is instantiated from article authoring/editor, galleries, external
video thumbnails, contributor/category forms, site settings and login
background settings. Its shared restyle will therefore apply to each existing
call site without changing their props or selection callbacks.

`tests/e2e/cms-media.spec.ts` covers successful/invalid/oversize uploads,
metadata edit, delete confirmation, in-use protection, broken media rendering,
video upload and resumable uploads. `tests/e2e/cms-galleries-videos-ads.spec.ts`
covers gallery validation, picker multi-select, captions, publish/archive,
keyboard reorder, gallery deletion, external-video URL validation and editor
save/remove. The existing reorder test exercises keyboard movement; no current
test covers pointer/touch reorder visuals.

## Requested visual states that do not exist

R3 will not add a drag/drop upload target or queue lifecycle, media list view,
tile selection/bulk operations, duration/usage facts absent from media props,
broken-image placeholder behavior, picker type filter/count chips/disabled-type
tiles, new gallery status filters/menus/loading skeletons, a new gallery grid
DnD strategy/drop overlay, external-video resolve preview/duration/self-hosted
items, or new labels/translations. These would require new UI behavior or data
not supplied by the current components.
