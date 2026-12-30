# JanaNews24 CMS design system — R1.8

The CMS theme is scoped to `.admin-theme` on the admin document root. Public and reader pages continue to use the original shared theme tokens and shared UI primitive classes. The admin login, forgot-password, reset-password and verification pages are excluded from this scope.

## Color tokens

| Token                                           | Light                                                            | Dark                                                             | Purpose                                   |
| ----------------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------- | ----------------------------------------- |
| `--admin-canvas`                                | `#E9EAED`                                                        | `#0F1013`                                                        | App canvas and sidebar surface            |
| `--admin-canvas-bottom`                         | `#EEEDF0`                                                        | `#121317`                                                        | Gentle lower edge of the canvas gradient  |
| `--admin-danger-solid-bg`                       | `#DC2626`                                                        | `#C62828`                                                        | Solid destructive actions                 |
| `--admin-danger-solid-fg`                       | `#FFFFFF`                                                        | `#FFFFFF`                                                        | Solid destructive action text             |
| `--admin-danger-solid-hover-bg`                 | `#B91C1C`                                                        | `#B71C1C`                                                        | Solid destructive hover                   |
| `--admin-danger-solid-active-bg`                | `#991B1B`                                                        | `#991B1B`                                                        | Solid destructive pressed state           |
| `--admin-danger-ring`                           | `#B42318`                                                        | `#FF8A78`                                                        | Destructive focus ring                    |
| `--admin-danger-soft-bg`                        | `#FAE4E5`                                                        | `#2D2F32`                                                        | Secondary destructive surface             |
| `--admin-danger-soft-fg`                        | `#9F1239`                                                        | `#FFB4A8`                                                        | Secondary destructive text                |
| `--admin-danger-soft-border`                    | `#9F1239`                                                        | `#FFB4A8`                                                        | Secondary destructive border              |
| `--admin-drawer-bg`                             | `#FEFEFF`                                                        | `#17181C`                                                        | Opaque mobile admin drawer                |
| `--admin-overlay-bg`                            | `rgb(0 0 0 / 45%)`                                               | `rgb(0 0 0 / 45%)`                                               | Mobile navigation overlay                 |
| `--admin-link`                                  | `#2865A3`                                                        | `#8DC8FF`                                                        | Accessible links                          |
| `--admin-row-fill`                              | `#F6F5F8`                                                        | `#1D1E23`                                                        | Nested panels and secondary surfaces      |
| `--admin-divider`                               | `rgb(15 23 42 / 8%)`                                             | `rgb(255 255 255 / 8%)`                                          | Short inset separators                    |
| `--admin-divider-strong`                        | `rgb(15 23 42 / 14%)`                                            | `rgb(255 255 255 / 18%)`                                         | Dashed upload-zone boundary               |
| `--admin-card-border`                           | `rgb(15 23 42 / 5%)`                                             | `rgb(255 255 255 / 6%)`                                          | Nearly invisible card edge                |
| `--admin-row-hover`                             | `rgb(15 23 42 / 3%)`                                             | `rgb(255 255 255 / 3%)`                                          | Faint row hover tint                      |
| `--admin-scrollbar-thumb`                       | `rgb(15 23 42 / 18%)`                                            | `rgb(255 255 255 / 18%)`                                         | Thin neutral admin scrollbar              |
| `--admin-border-subtle`                         | `var(--admin-divider)`                                           | `var(--admin-divider)`                                           | Compatibility alias for inset dividers    |
| `--background`                                  | `#E9EAED`                                                        | `#0F1013`                                                        | Semantic page background                  |
| `--foreground`                                  | `#17191D`                                                        | `#F2F4F6`                                                        | Primary text                              |
| `--card`, `--popover`                           | `#FEFEFF`                                                        | `#17181C`                                                        | Panels and portal surfaces                |
| `--card-foreground`, `--popover-foreground`     | `#17191D`                                                        | `#F2F4F6`                                                        | Panel text                                |
| `--primary`                                     | `#17191D`                                                        | `#F2F4F6`                                                        | Main action and emphasis                  |
| `--primary-foreground`                          | `#FFFFFF`                                                        | `#0F1013`                                                        | Main-action text                          |
| `--secondary`, `--muted`, `--accent`            | `#F6F5F8`                                                        | `#1D1E23`                                                        | Quiet fills and hover states              |
| `--secondary-foreground`, `--accent-foreground` | `#25282D`                                                        | `#F2F4F6`                                                        | Secondary/hover text                      |
| `--muted-foreground`                            | `#59616B`                                                        | `#B4BAC2`                                                        | Secondary text                            |
| `--border`                                      | `var(--admin-card-border)`                                       | `var(--admin-card-border)`                                       | Card and panel edge                       |
| `--input`                                       | `rgb(15 23 42 / 10%)`                                            | `rgb(255 255 255 / 10%)`                                         | Clear but light control border            |
| `--ring`                                        | `#C74634`                                                        | `#FF8A78`                                                        | Focus indicator                           |
| `--destructive`                                 | `#B42318`                                                        | `#FF8A78`                                                        | Destructive action                        |
| `--chart-1` … `--chart-5`                       | `#E5533D`, `#4387C5`, `#43A875`, `#D49A31`, `#8467C8`            | `#FF8A78`, `#76B8F0`, `#76D6A4`, `#F0C36E`, `#B8A0F0`            | Existing shared chart palette             |
| `--admin-chart-1` … `--admin-chart-6`           | `#E5533D`, `#4387C5`, `#64748B`, `#34865C`, `#B37812`, `#8467C8` | `#FF8A78`, `#76B8F0`, `#94A3B8`, `#76D6A4`, `#F0C36E`, `#B8A0F0` | Admin analytics chart and data-bar colors |
| `--admin-code-bg`, `--admin-code-fg`            | `#F1F3F5`, `#1F2937`                                             | `#111318`, `#E5E7EB`                                             | Readable HTML-ad code surface             |
| `--sidebar`                                     | `#E9EAED`                                                        | `#0F1013`                                                        | Sidebar canvas                            |
| `--sidebar-foreground`                          | `#59616B`                                                        | `#B4BAC2`                                                        | Sidebar text                              |
| `--sidebar-primary`                             | `#FEFEFF`                                                        | `#17181C`                                                        | Active nav background                     |
| `--sidebar-primary-foreground`                  | `#17191D`                                                        | `#F2F4F6`                                                        | Active nav text                           |
| `--sidebar-accent`                              | `#F6F5F8`                                                        | `#1D1E23`                                                        | Sidebar hover fill                        |
| `--sidebar-accent-foreground`                   | `#25282D`                                                        | `#F2F4F6`                                                        | Sidebar hover text                        |
| `--sidebar-border`                              | `transparent`                                                    | `transparent`                                                    | No sidebar edge                           |
| `--sidebar-ring`                                | `#C74634`                                                        | `#FF8A78`                                                        | Sidebar focus indicator                   |
| `--admin-provider-youtube-soft`                 | `#FCE8E6`                                                        | `#3D2020`                                                        | Muted YouTube provider tile               |
| `--admin-provider-youtube-foreground`           | `#A50E0E`                                                        | `#FFB4A8`                                                        | YouTube provider icon                     |
| `--admin-provider-facebook-soft`                | `#E7F0FF`                                                        | `#1C2B3D`                                                        | Muted Facebook provider tile              |
| `--admin-provider-facebook-foreground`          | `#1D4ED8`                                                        | `#A9CCFF`                                                        | Facebook provider icon                    |

### Status colors

| Role    | Light background / foreground | Dark background / foreground |
| ------- | ----------------------------- | ---------------------------- |
| Success | `#DCFCE7` / `#166534`         | `#153323` / `#98E5B4`        |
| Warning | `#FEF3C7` / `#854D0E`         | `#3A2D12` / `#F6D186`        |
| Danger  | `#FFE4E6` / `#9F1239`         | `#3D2020` / `#FFB4A8`        |
| Info    | `#EDE9FE` / `#5B21B6`         | `#30234C` / `#D2C0FF`        |
| Neutral | `#EFF1F4` / `#4B5563`         | `#2B3037` / `#CED3DB`        |

Status map: article `published` and notice `live` use success; article/notice `scheduled` uses info; comment `approved` uses success; `pending` uses warning; comment `rejected`/`spam` uses danger; `archived`, `hidden`, and notice `inactive` use neutral; notice `expired` uses neutral. Unknown statuses must not silently acquire a misleading semantic color.

## Radius and shadow scales

| Use                              | Radius   |
| -------------------------------- | -------- |
| Main cards                       | `20px`   |
| Nested cards, data rows, dialogs | `14px`   |
| Buttons, inputs, controls        | `12px`   |
| Small chips and icon controls    | `8px`    |
| Status pills                     | `9999px` |

| Shadow               | Value                                                               |
| -------------------- | ------------------------------------------------------------------- |
| Card                 | `0 1px 2px rgb(16 24 40 / 3%), 0 6px 18px -12px rgb(16 24 40 / 9%)` |
| Active item          | `0 1px 2px rgb(16 24 40 / 6%)`                                      |
| Floating menu/dialog | `0 10px 26px rgb(16 24 40 / 10%)`                                   |

Dark mode uses the same radii, with low-opacity black shadows retained only where they help separate floating surfaces. It uses
`#0F1013` canvas, `#17181C` cards, and `#1D1E23` nested surfaces; no pure-black or pure-white blocks are used.

## Spacing and type scales

- Base spacing follows the existing Tailwind scale. Main content uses `24px` desktop gutters and `16px` mobile gutters; card padding is `20–24px`; related panels use `12–16px` gaps.
- Base text is `14px`, supporting text `13px`, and captions `12px` minimum. Page titles are `28px` semibold with a `6px` subtitle gap; card titles are `15px` semibold; subsection titles are `13px` semibold and muted. KPI labels are `13px` and values `28px` semibold. Existing font stacks, including the Bangla font, remain unchanged.
- Bangla text keeps line height of at least `1.6`; no uppercase transform is applied. Latin headings may use slightly tighter tracking.
- Muted text is `#59616B` on light surfaces and `#B4BAC2` on dark surfaces; both are selected to retain WCAG AA contrast on their corresponding surfaces.

### Shell geometry tokens

| Token                    | Desktop | Mobile | Purpose                                     |
| ------------------------ | ------- | ------ | ------------------------------------------- |
| `--admin-header-height`  | `56px`  | `52px` | Sticky CMS header height                    |
| `--admin-content-gutter` | `28px`  | `16px` | Shared page and header horizontal alignment |

## Icons and motion

- Continue using Lucide. Admin icons use `1.5` stroke width, `18px` in navigation and `16px` inline.
- Motion tokens are 140ms for micro-interactions, 200ms for UI changes, 240ms for page cross-fades and panels, and 320ms for tab travel. Tab movement uses `cubic-bezier(0.22, 1, 0.36, 1)`; the other transitions use `cubic-bezier(0.2, 0.8, 0.2, 1)`. Admin pages cross-fade as overlapping views while the persistent shell remains stationary; this avoids a blank beat between pages. Only interactive surfaces lift on hover. Reduced-motion preferences shorten these animations to 1ms.
- Keyboard interaction, focus order, focus visibility, labels, roles and accessibility attributes remain unchanged.

## Component rules

- The canvas is `#E9EAED` in light mode with a gentle gradient to `#EEEDF0`; cards are `#FEFEFF`, and secondary surfaces are `#F6F5F8`. Cards use a near-invisible edge and soft shadow. Fields remain white in light mode.
- The sidebar and sticky top bar share the same fixed canvas gradient; the top bar is opaque and has only a scroll-triggered inset hairline. The sidebar has no edge, outline, or shadow; active links are quiet card surfaces. The scrolling navigation fades over its final 16px and keeps 16px of bottom scroll padding.
- The admin sidebar has no user block in its footer. Profile settings and logout remain in the top-bar user menu; password and site settings remain in the system navigation. The adjacent language and theme controls are compact segmented pills, with Sun/Moon theme choices and translated accessible labels.
- Primary buttons use near-black on light mode and light text on dark mode; controls use a `12px` radius and a light visible border. Inputs are 40px high with a visible coral-accent focus ring.
- Destructive primary actions use the solid danger tokens; secondary remove actions and destructive status badges use the soft danger tokens. Contrast is at least 4.83:1 for solid text, 6.60:1 for soft text, and 6.52:1 for the light focus ring; dark mode values are 5.62:1, 7.89:1, and 7.74:1 respectively.
- Tables retain sorting, selection, pagination and row actions. Header text is compact and muted; rows use inset hairlines. Responsive table/card presentation follows the available content width, and compact rows sit on an opaque card surface so the sidebar does not force a too-narrow table. Hover feedback is reserved for interactive links, controls, and selectable tiles, not static list or table containers.
- Article, Site settings, comments, advertising, media-picker, and login-background device tabs share one horizontally scrollable navigation surface. One measured active surface travels between triggers and resizes to fit; each page retains ownership of selection and navigation. The associated content enters as part of the same view change.
- The dashboard keeps its existing metrics, article lists, pending-comment count, and top-article list. At wide widths, the recent-article surface leads and the existing supporting cards form a quieter side column; the composition stacks at smaller widths.
- Existing stat values remain unchanged and render with short centered divider ticks, becoming a 2×2 grid at narrow widths.
- Admin scrollbars are thin, use a transparent track, have no arrow buttons, and remain scoped to `.admin-theme`.
- Dialogs, dropdowns, tooltips, selects and Sonner toasts inherit theme variables through the root element, including when rendered into portals.
- Dashboard metrics and existing articles/comments/analytics content may be regrouped into primary and supporting surfaces; no new widgets, data, routes, or workflows are introduced.

## R3 media and gallery surfaces

- Media upload zones use an inset dashed boundary from `--admin-divider-strong`; existing upload progress remains a single-file progress row and uses the existing accent token.
- Media and picker thumbnails reserve a 4:3 surface. Filenames appear on hover and on touch devices; thumbnail scaling is limited to 1.02 and disabled for reduced motion.
- The shared media picker uses a scrollable library body with a pinned footer, an opaque card surface, and a full-screen safe-area sheet below 640px. Its existing selection and upload behavior is unchanged.
- Gallery editing uses a two-column details/photos layout from 768px; existing sortable rows, sensors, keyboard behavior, and server-side reorder actions are retained. The existing external video records use muted, accessible provider tiles; no new provider handling is implied by these visual tokens.
- Only the YouTube and Facebook provider-tint tokens are added. Missing media usage facts, duration, broken-file treatment, picker type filters, gallery drag indicators, and URL-resolution previews are not fabricated where the current props/UI do not provide them.

Provider foreground contrast against its paired tint, calculated from the
token hex values, is at least 5.84:1 in light mode and 8.66:1 in dark mode.

## R4 taxonomy and people surfaces

- Category rows stay inside one card with inset separators, a neutral locked System pill, existing navigation/Inactive indicators, monospaced slug chips, and a 40px scoped sortable handle. The existing recursive sibling lists and keyboard/pointer sensors remain unchanged.
- Tag and contributor tables reuse the existing table, filter, empty-state, pagination, and confirmation components. Their pills derive from the existing semantic status and chart tokens; no new color tokens are introduced.
- Contributor type tint backgrounds use `color-mix()` with the existing `--chart-1` through `--chart-5` and info tokens, with card-foreground text. The contributor form becomes a two-column profile/side layout at desktop widths and stacks on narrow screens.
- Category count chips, searchable parent options, tag autocomplete/edit-cancel states, contributor profile-image URLs/counts/linked indicators, row menus, and DnD drop-target states are not added where the current props or interaction components do not provide them.

The six contributor type-pill foreground/background pairs have a minimum
calculated contrast of 13.64:1 in light mode and 11.82:1 in dark mode.

## R5 homepage, breaking news, and notice strips

- Homepage sections retain their existing editable forms and reorder interactions. Section surfaces use the primary card tokens; source/active metadata and the requested layout/item-count indicators use existing neutral, chart, and warning tokens. Homepage item rows, breaking entries, and notice rows use inset separators rather than individual bordered boxes.
- Existing item windows, breaking-entry windows and notice status/date metadata render as compact pills. Breaking status is derived for display from the existing active/start/end values and uses the existing translated notice status labels; the stored values and request behavior are unchanged.
- The shared published-article search retains its explicit search/Enter mechanics, loading, error, empty and result states. Existing results receive opaque popover-like styling without changing the result data or adding combobox keyboard navigation.
- The notice editor toolbar, one-paragraph editing surface, schedule controls, preset buttons, status list, and link dialog use existing theme tokens. The speed control remains a select; its interaction is unchanged.
- No design tokens, packages, translations, routes, props, permissions, validations, public components, or form/search/reorder behavior were changed. The public homepage, breaking ticker, and notice-strip renderer remain outside the R5 CSS scope.
- The current admin has no notice-strip live-preview component or title field, and homepage item props do not include thumbnails/category/public dates. These absent features/data are documented in `R5-AUDIT.md` and are not fabricated as part of this visual-only phase.

## R6 comments, newsletter, advertising, and analytics

- Comment moderation uses underline status tabs, inset row separators, name-derived initials tiles, relative-time labels with exact-date tooltips, readable wrapping for long comment text, and a fixed bulk-action bar with a selected count, safe-area spacing, and room below for pagination. The Clear action resets only local selection/note/error state; server moderation and the selection cap are unchanged.
- Newsletter retains its existing filters, six table columns, CSV link, and `active`/`pending`/`unsubscribed` statuses. No summary counts or export loading state are inferred.
- Advertising uses keyboard-operable tabs for its four existing sections. All panels remain mounted while hidden so tab changes do not discard unsaved form state. Ad-type choices come from the existing controller props; conditional groups, the code surface, and warning-tinted cascade descriptions are presentation-only. Missing thumbnails and video support are not invented.
- The existing daily-views visualization keeps its accessible table and exact data while gaining horizontal dashed guides, responsive bars, and an explicit empty state. Top-article and breakdown values receive numeric bars only where those values already exist; no ranges, KPIs, deltas, series, or loading states are added.
- `--admin-chart-1` through `--admin-chart-6` use light/dark foreground colors that meet the requested 3:1 contrast against their corresponding admin card surfaces. The HTML code-surface tokens retain high text contrast in both themes.

The admin chart-token contrast ratios against card backgrounds are at least
`3.70:1` in light mode and `6.92:1` in dark mode. Existing public styles and
analytics data contracts remain unchanged.

## Reference measurements

The requested `docs/ui-redesign/reference/` files were not present in the checkout. The supplied captures were sampled with Pillow instead:
`docs/ui-redesign/reference/Screenshot from 2026-12-23 11-58-45.png` (target, 792×527) and
`docs/ui-redesign/reference/Screenshot from 2026-12-23 18-32-30.png` (current R1, 1914×883).
Samples below are the most frequent RGB values in the stated regions; antialiasing and shadows produce nearby colors.

| Surface/check        | Target capture measurement                                                        | Current R1 capture measurement                | R1.8 token/target                                                                   |
| -------------------- | --------------------------------------------------------------------------------- | --------------------------------------------- | ----------------------------------------------------------------------------------- |
| Sidebar canvas       | `#E9EAED` dominant in x=18–150, y=40–500                                          | `#F5F6F7` dominant in x=20–245, y=50–860      | `--admin-canvas: #E9EAED`                                                           |
| Main content gutter  | `#F6F7FA` dominant in x=155–178, y=260–500                                        | `#F5F6F7` dominant in x=255–280, y=60–860     | Unified with sidebar per the requested treatment; subtle gradient ends at `#EEEDF0` |
| Primary surface      | Near-white `#FDFEFF` dominant in the target KPI area                              | Pure `#FFFFFF` dominant in the R1 KPI area    | `--card: #FEFEFF`                                                                   |
| Nested/table surface | Pale cool neutral; sampled panel region clusters around `#F7F5F7`                 | Predominantly `#FFFFFF`                       | `--admin-row-fill: #F6F5F8`                                                         |
| Sidebar/content edge | No visible separating edge in target                                              | x=254 sampled `#EAEBEC` between canvas pixels | Transparent sidebar/sidebar-inset borders and shadows                               |
| KPI separator        | Short centered ticks; target proportions are visually about 40–50% of card height | Vertical rule spans the full 94px strip       | `::before` tick height `44%`                                                        |
| Row separators       | Inset, low-contrast hairlines                                                     | Individual rounded bordered boxes             | `--admin-divider`, inset 20px; last row omitted                                     |

The target capture's main content gutter is lighter than its sidebar (approximately `#F6F7FA` versus `#E9EAED`). R1.8 intentionally uses one shared canvas value, as requested, and keeps the lower gradient subtle rather than reproducing that content/sidebar split.

R1.8 pixel verification used `screens/R1.8/after-dashboard-light-en-1440.png`: the top canvas sample is `#E9EAED`; the lower sidebar sample is `#EDECEF`, within one channel value of the `#EEEDF0` endpoint. Across the unobstructed sidebar/content boundary sample (x=276–290, y=40–90), no vertical edge is present and the maximum channel difference from the canvas token is 1. The KPI tick at x=564 spans y=183–223 (41px) over a 95px strip (0.43).

### Muted-text contrast audit

WCAG relative-luminance ratios were calculated from the exact token hex values with a Python script. The unchanged muted text tokens pass AA (4.5:1) on the canvas, primary card, and nested surface in both themes.

| Theme | Text token |   Canvas |     Card |   Nested |
| ----- | ---------- | -------: | -------: | -------: |
| Light | `#59616B`  | `5.22:1` | `6.23:1` | `5.78:1` |
| Dark  | `#B4BAC2`  | `9.73:1` | `9.07:1` | `8.51:1` |
