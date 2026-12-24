# CMS redesign audit — R1.1

## Scope and references

This audit covers the authenticated CMS only. The marketing analytics screenshot is the visual source: a very light neutral canvas, white rounded panels, restrained borders and shadows, compact typography, muted table labels, soft status colors and fine-line icons. The current CMS screenshot is the structure and behavior reference; its navigation, controls, content, ordering and responsive behavior must stay in place.

The public portal and reader pages use the same Tailwind setup but must remain unchanged. The admin login, forgot-password, reset-password and verification pages are also out of scope for visual changes in this phase.

The requested `CLAUDE.md` was not present in the repository. The active project instructions are in [`Antigravity.md`](../../Antigravity.md). Admin responsibilities and access rules were checked in sections 5, 7.1 and 7.2 of [`docs/backend/ARCHITECTURE.md`](../backend/ARCHITECTURE.md).

## Admin files and component map

- **Root and theme:** [`resources/views/admin.blade.php`](../../resources/views/admin.blade.php) is the admin Inertia root. [`resources/css/app.css`](../../resources/css/app.css) defines the shared Tailwind theme and global `:root`/`.dark` tokens. [`resources/js/hooks/use-appearance.tsx`](../../resources/js/hooks/use-appearance.tsx) applies dark mode to `document.documentElement`.
- **Shell:** [`resources/js/layouts/admin-layout.tsx`](../../resources/js/layouts/admin-layout.tsx) renders the sidebar, top bar, notification and account menus, locale/theme controls, main content, flash messages and page-error boundary. The sidebar and top bar are currently composed in this file. [`resources/js/components/app-shell.tsx`](../../resources/js/components/app-shell.tsx), [`resources/js/components/app-content.tsx`](../../resources/js/components/app-content.tsx) and [`resources/js/components/ui/sidebar.tsx`](../../resources/js/components/ui/sidebar.tsx) provide the shared responsive shell and collapse behavior.
- **Shared admin components:** [`resources/js/components/admin/`](../../resources/js/components/admin) contains the `PageHeader`, `DataTable`, `FilterBar`, `StatusBadge`, `EmptyState`, `Pagination`, `ConfirmDialog`, `FlashToaster`, permission selector, media picker, form fields, sortable list, TipTap notice editor, and the rest of the editorial forms and controls. The article editor toolbar/content are in [`resources/js/components/editor/`](../../resources/js/components/editor).
- **Dashboard:** [`resources/js/pages/admin/dashboard.tsx`](../../resources/js/pages/admin/dashboard.tsx) renders existing article counts, scheduled/latest article lists and optional comment/top-article widgets.
- **UI primitives used by the admin:** button, input, label, card, badge, checkbox, select, toggle group, avatar, sidebar, dropdown menu, dialog, sheet, separator, skeleton, tooltip, spinner and sonner. These are shared with public/reader flows; their default non-admin appearance must not be changed.
- **Translations and behavior:** admin copy is supplied through `resources/js/i18n/{en,bn}.ts`; the shell uses permission-derived navigation, nested-route matching, Inertia navigation, locale selection, theme selection and mobile sidebar collapse. These are not redesign targets.

## Current hard-coded style inventory

A targeted scan of `resources/js/pages/admin/**/*.tsx` and `resources/js/components/admin/**/*.tsx` for the requested utility patterns (`bg-white`, `bg-gray-*`, `border-gray-*`, `text-gray-*`, `rounded-*`, `shadow-*`, hex colors and inline `style` props) found **135 matching source lines across 48 files**. Of these, **13 lines are in the four untouched admin authentication pages**; **122 matching lines remain in the authenticated CMS scope**.

The count is a line count, not an estimate of unique token values. It includes neutral radius and shadow utilities as well as color declarations. It does not count semantic token classes (for example `bg-muted`) as hard-coded, nor does it mean every matched line needs a TSX edit: many can be themed through the scoped CSS variables and admin selectors. The especially style-dense groups are shared admin forms/editors, the advertising and settings pages, the data table, homepage curation, comments and media tooling.

The current dashboard's stat cards are individual border-only tiles, and its article lists use bordered rows. It contains no chart. The dashboard data and component hierarchy can be retained while restyling the stats as one divided strip and the rows as soft nested tiles.

## Guardrails for implementation

1. Keep the existing global `:root`, `.dark`, and `.public-site` tokens unchanged; add CMS values under `.admin-theme` and `.admin-theme.dark`.
2. Put `.admin-theme` on the admin document's `<html>` element, not a React wrapper, so Radix and Sonner portals inherit the scoped theme.
3. Keep shared UI primitive classes and default rendering unchanged; use scoped token overrides and admin-only component classes.
4. Preserve all navigation, authorization, labels, accessibility attributes, keyboard interactions, mobile collapse, locale/theme controls, and page data.
5. Do not query or write to any manual/developer database; Playwright may use
   only this developer's `_e2e` database or the colleague's separately
   configured `_e2e` database.
