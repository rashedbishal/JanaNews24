# Phase R4 — taxonomy and people audit

## Scope and constraints

This audit records the existing admin categories, tags and contributors
interfaces before visual changes. The implementation is presentation-only:
routes, props, permissions, validations, form submission, labels and
translations, delete protections, and ordering behavior stay unchanged. Public
pages and `StatusBadge` consumers outside the admin scope are out of scope.

## Screens, components and states

| Screen or component                   | Existing states and conditional content                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Categories index                      | The controller returns a flat list; `makeTree` builds a recursive tree and each sibling group is always expanded. Category rows show name, kind label, slug, optional route key, system badge, and inactive label. `show_in_menu` and `name_en` are available but not shown. Empty tree uses `EmptyState`. Reordering is permission-gated and uses a separate `SortableList` for each parent group. There is no index loading state, category count, expand/collapse, row menu, or explicit drag-over/invalid-drop state.                                                                                                                  |
| Category tree and deletion protection | System-view rows hide Delete. Editorial rows show a confirmation action when `can_delete` is true; otherwise a disabled button carries the translated protection explanation in its `title`. `can_delete` is false for system views, categories used by homepage sections, categories with children, or categories associated with articles. The controller does not pass the child/article counts to the page. Edit remains permission-gated.                                                                                                                                                                                             |
| Category create/edit form             | Text fields include name, English name, slug, kind, parent and route key; there is description, optional image picker, menu and active switches, inline field errors, processing submit, and unsaved-change tracking for the selected image. Parent choices are native select options with em-dash depth prefixes, not searchable. On system-view edit, slug/kind/parent/route fields are disabled and their values are included through hidden inputs; a warning note explains the lock. No category-delete action or skeleton exists on these forms.                                                                                     |
| Tags index                            | Search uses `FilterBar`; tag creation is permission-gated and has name/slug fields, validation errors and processing text. When edit permission exists, every row renders an inline name/slug form with a Save button; there is no separate edit mode or cancel action. Article usage count is a table cell. Delete is permission-gated and confirmed; its description says the tag association will be removed, but does not interpolate a usage count. DataTable supplies its existing mobile cards, empty state and pagination. The page does not pass a loading state.                                                                 |
| Article tag selector                  | The article taxonomy section uses `MultiSelectField`, which renders a native `<select multiple>`. No tag-autocomplete/popover component exists in the current article form. The selector is already scoped through the article taxonomy card and has existing labels and validation.                                                                                                                                                                                                                                                                                                                                                       |
| Contributors index                    | Filters are type and active/inactive only; there is no search field. Rows show name, English name or slug fallback, optional designation, type label and active/inactive text. The controller uses published-article count to derive `can_delete`, but does not return the count; it returns only profile image filename, not an image URL. Delete is confirmed when allowed and otherwise disabled with the translated protection message. No avatar, article-count chip, linked indicator, status badge, loading prop or contributor-specific empty state is rendered. DataTable supplies pagination and the current mobile-card layout. |
| Contributor create/edit form          | Name, English name, slug, contributor type, designation, bio, profile-image picker, active switch, field validation/counters, processing submit, and unsaved-change tracking for the selected image are present. The selected new image previews through `MediaImage`; an existing image is represented by its filename only. The profile form is a single-column card with a two-column field grid at small widths. There is no public-profile link action.                                                                                                                                                                               |
| Shared sortable list                  | Reordering uses the existing 6px pointer activation threshold and keyboard sensor, with optimistic order and rollback on server error. The generic component renders a 32px handle, bordered rounded rows, and a raised translucent shadow while dragging. It does not expose a drop-target or invalid-target state. It is shared by other admin screens, so R4 styling must be scoped to the category tree.                                                                                                                                                                                                                               |
| Shared dialogs and badges             | Category, tag and contributor deletion use `ConfirmDialog`; category and contributor protections are represented by a disabled button/title. The existing `StatusBadge` only supports article/comment statuses and is not used by these pages.                                                                                                                                                                                                                                                                                                                                                                                             |

## Existing styling inventory

- Category rows are recursively nested in generic sortable rows. The recursive
  child wrapper uses `border-l pl-4`; row content uses wrapping flex groups,
  small rounded kind/inactive chips, and a slug line. The System badge currently
  contains literal amber Tailwind palette classes. Edit/Delete controls are
  inline buttons, not a row menu.
- Category forms and contributor forms use a `rounded-lg border` container,
  `space-y-5`, padded fields and semantic `TextField`, `SelectField`,
  `TextareaField`, and `SwitchField` components. Category system warnings use
  `admin-warning-notice` and `admin-warning-pill`; the category list badge is
  the outlier with hard-coded amber utilities.
- Tags and contributors use shared `DataTable`, `FilterBar`, `Pagination`,
  `EmptyState`, `ConfirmDialog`, and UI primitives. Tags edit rows use a
  responsive grid form with normal text inputs and a text Save button; create
  uses a separate bordered form.
- Contributor type and active state are plain text inside table cells; list
  rows have no avatar treatment. Contributor metadata does not include a
  profile image URL or published-article count.
- Existing category DnD is the shared vertical list, not a category-aware tree
  DnD implementation. No drag-over/drop-target state is available to style.
- No literal colors appear in the taxonomy/contributor forms except the
  category System badge's amber utility classes. No R4-specific CSS selectors
  existed before the restyle.

## Requested visuals not backed by existing UI or props

R4 will not add category expand/collapse, cross-parent tree drag targets,
drag-over/drop indicators, searchable parent selection, article/child count
chips, tag autocomplete, tag edit/cancel modes, contributor search, profile
image URLs, published-article counts, linked indicators, row menus, loading
skeletons, or public-profile links. Those require new interaction, copy, or
data-contract changes rather than visual restyling.
