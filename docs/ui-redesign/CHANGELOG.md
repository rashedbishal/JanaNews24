# UI redesign changelog

## Reference-led CMS interaction redesign

- Replaced independent selected-tab fills with one measured active surface that
  travels and resizes across the existing CMS tab groups; tab selection and
  navigation behavior remain unchanged.
- Added coordinated tab-content transitions and overlapping admin-page
  cross-fades while keeping the persistent shell stationary. Hover lift is
  limited to interactive gallery and dashboard rows.
- Re-composed the existing dashboard into a primary article surface and
  supporting metrics/content column at wide widths; no data or actions were
  added or removed.

## Reference-led CMS interaction polish

- Unified the existing article, Site settings, comment, advertising, media
  picker, and login-background device tabs under one responsive segmented
  treatment without changing their existing actions or selection behavior.
- Reduced card and floating-surface shadow weight, standardized motion easing
  and timings, added subtle page-header and panel entrances, and respected
  reduced-motion preferences.

## Responsive CMS table layouts

- Switched shared data tables to their compact list presentation based on
  available content width, avoiding cramped tables beside the desktop sidebar.
- Restored a visible card surface around compact table rows and constrained the
  admin main content so narrow layouts do not widen the page.
- Added responsive viewport coverage for the authenticated admin route matrix.

## Chunk 63 — Admin consistency fixes

- Restored the original horizontal tabs, unboxed form width, and in-flow save
  action on Site settings while retaining its current settings fields.
- Added admin-only solid and soft destructive-control tokens and applied them
  to buttons, badges, alerts, and destructive menu items. The homepage “Delete
  section” action is solid red with white text; row-level remove actions remain
  soft. Added a contrast regression check and documented the sweep in
  `DESTRUCTIVE-SWEEP.md`.
- Removed hover fills from static admin table/list/card containers while
  retaining feedback on interactive links, controls, and selectable tiles.
  Added the reviewed interactive-hover allowlist to `npm run check`.
- Restored a vertically scrollable, evenly spaced collapsed sidebar with
  full-size icon targets and made the mobile drawer explicitly opaque with
  safe-area padding and a separate overlay.
- Combined personal profile, password, and appearance settings at
  `/admin/personal-settings` as a single scrollable page; the existing Site
  settings route remains `/admin/settings`, and prior personal-page URLs
  redirect to the combined page without section fragments.

## Chunk 62 — Shell cleanup

- Removed the static initials/name/chevron block from the admin sidebar footer; it contained no menu or actions. The top-bar user dropdown remains unchanged with Profile settings and Logout. Password, Site settings, Admin accounts, and Audit logs remain in their sidebar navigation groups.
- Made the sticky admin header opaque and aligned its height and horizontal content gutter with the page, while sharing the fixed canvas gradient with the sidebar. Kept only the existing scroll-triggered inset divider and positioned sticky in-page controls below the header.
- Reduced the sidebar navigation fade to 16px, added 16px bottom scroll padding with mobile safe-area support, and removed the unused sidebar user-block CSS.
- Replaced the text theme button with a segmented Sun/Moon control using the existing appearance hook, persistence behavior, and translated accessible labels. It follows the language switch's active/inactive pill treatment and has no tooltip. No translation keys or shared UI primitive defaults changed.

## R6 — Comments, Newsletter, Advertising, and Analytics

- Restyled comment status tabs, filters, divided rows, initials tiles, inline
  moderation controls, relative-time labels, the cap warning, and the
  safe-area-aware bulk action bar with a selected count. Added a Clear action
  that resets only local bulk-selection state.
- Restyled newsletter filters, export action, status pills, and the existing
  six-column table without adding summary metrics or changing CSV behavior.
- Added accessible, keyboard-operable tabs for the four advertising sections
  while keeping every panel mounted to preserve unsaved form state. Restyled
  the existing conditional ad-type fields and HTML code surface; no ad type,
  preview URL, or server capability was added. Existing cascade descriptions
  now use a soft warning tile in the confirmation dialog.
- Restyled the existing daily views chart and analytics lists with scoped chart
  tokens, ranking chips, and numeric inline bars. Added explicit no-data
  surfaces without introducing ranges, KPIs, deltas, chart series, or loading
  states.
- Added admin-only presentation markers/styles and English/Bangla copy for
  Clear. Existing routes, permissions, validations, form payloads, selection
  limits, export behavior, records, and public rendering remain unchanged.

## R5 — Homepage, Breaking News, and Notice Strips

- Restyled homepage section cards, source warnings, item windows/counts, and
  article-search results while preserving the existing forms and sortable
  interactions.
- Restyled breaking-news entries with visible override headlines, derived
  schedule-state pills, existing time windows, and headline counters; create,
  edit, delete, search, and reorder behavior is unchanged.
- Restyled the notice-strip list and form, including status/speed/date pills,
  inset row separators, the existing TipTap toolbar/editor, and schedule
  presets. The public notice-strip renderer and public theme remain untouched.
- Added admin-only presentation markers and CSS; reused R1.8 tokens without
  adding tokens, translations, packages, props, routes, or interaction logic.
- The current app has no admin live-preview or notice title field, and the
  homepage item response omits image/category/public-date data. These gaps are
  recorded in `R5-AUDIT.md`; no missing data or UI feature was invented.

## R4 — Taxonomy and people

- Restyled the existing category tree and create/edit form, including neutral
  system-view lock badges, menu/Inactive pills, inset rows, slug chips, and
  disabled delete-protection cues. Category sorting remains scoped to the
  existing generic sortable component.
- Restyled tag creation, inline name/slug editing, usage count, filtering,
  tables, and existing delete confirmation.
- Restyled contributor rows with initials avatars, six token-derived type tints,
  active/inactive pills, and the existing protection state; arranged the
  contributor form into responsive profile and bio/photo cards.
- Added only presentation markers and scoped CSS. No design tokens, packages,
  translations, routes, data props, permissions, or form/DnD behavior were
  added or changed. Shared `SortableList`, `DataTable`, `StatusBadge`, and
  `MediaPicker` behavior remains untouched.
- The audit records absent features that remain unimplemented, including
  category article counts/collapse and cross-parent drop states, tag
  autocomplete/edit-cancel states, and contributor image URLs/article counts,
  linked indicators, search, and public-profile links.

## R3 — Media, galleries, and external videos

- Restyled the existing media upload panel, library tiles, metadata dialog, and
  shared media picker with scoped surfaces, reserved thumbnail ratios, subtle
  progress styling, selection rings, and mobile picker safe-area treatment.
- Restyled gallery index cards and the existing gallery editor into a
  responsive details/photos layout while preserving the existing sortable
  component, mouse/touch activation, keyboard sensor, and reorder behavior.
- Added muted YouTube/Facebook provider icon tiles to existing external-video
  records and styled the existing URL form and delete-disabled state.
- Added `--admin-divider-strong` and provider tint/foreground tokens; recorded
  them in `DESIGN_SYSTEM.md`. No packages, translations, routes, props,
  permissions, upload behavior, form behavior, or public styles were changed.
- Features not present in the current UI/data (upload drop zone/queue,
  processing states, media usage facts, durations, list view, picker type
  filter, URL-resolution preview, and gallery drag indicators) were not added.

## R1.8 — CMS theme corrections

- Aligned the admin canvas, cards, nested panels, borders, shadows, radii,
  divider ticks, typography, and scrollbar tokens with the supplied dashboard
  reference captures. Recorded measured regions, current-vs-target differences,
  and light/dark muted-text contrast in `DESIGN_SYSTEM.md`.
- Removed the sidebar/sidebar-inset edge and shadow, kept the sidebar on the
  canvas, added the navigation fade and footer initials tile, and made the
  top-bar hairline appear only while the page is scrolled.
- Replaced full-height KPI borders and boxed dashboard/mobile-table rows with
  short ticks and inset separators; styled settings groups, permission groups,
  filter bars, and desktop table rows with the same divider language.
- Added only presentation markers and scroll-state styling. No translations,
  routes, props, permissions, data, or interaction rules changed. The theme
  remains scoped to `.admin-theme`; the public-theme baseline is unchanged.

## R1.3 — component layer

- Restyled CMS-owned shared components through admin-scoped tokens and selectors.
- No files under `resources/js/components/ui/` were changed; their default public and reader rendering remains unchanged.

## R2 — Articles module

- Restyled the existing article index, show, create/edit form, publication panel,
  correction list/form, media picker, and editor dialogs under `.admin-theme`.
- Kept filtered-empty content visible in wide-table layouts and constrained
  form cards to the available mobile width; no horizontal page scroll is
  introduced.
- Added presentation-only data markers to article pages and section components;
  the SEO section now follows the other supporting cards in the form sidebar.
  Existing routes, props, permissions, validations, form behavior, translations,
  test IDs, TipTap schema, and unsaved-change logic were not changed.
- Reused the existing R1 color, radius, shadow, and status tokens; no design
  tokens or packages were added. Replaced the SEO and character-counter
  palette utilities with scoped token styling, and overrode field-error colors
  only inside the article form/dialog so public errors remain unchanged.
- Shared admin components touched: `FilterBar`, `Pagination`, `FormField`,
  `CharCounter`, `ConfirmDialog`, `MediaPicker`, `ArticleCorrectionForm`,
  `ArticlePublicationPanel`, `ArticleEditor`, and the article section
  components. `DataTable`, `EmptyState`, `StatusBadge`, `PageHeader`, and
  shared UI primitives were styled through existing hooks or scoped CSS and
  were not behaviorally changed.
- No shared `resources/js/components/ui/*` files or global article-body/editor
  typography rules were changed. The existing active/deleted tabs, status
  filter, conditional actions, and mobile stacked table remain the only
  implemented variants; no missing tabs, menus, actions, or filter controls
  were introduced.
