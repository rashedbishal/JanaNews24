# JanaNews24 CMS design system — R1

The CMS theme is scoped to `.admin-theme` on the admin document root. Public and reader pages continue to use the original shared theme tokens and shared UI primitive classes. The admin login, forgot-password, reset-password and verification pages are excluded from this scope.

## Color tokens

| Token                                           | Light                                                 | Dark                                                  | Purpose                                               |
| ----------------------------------------------- | ----------------------------------------------------- | ----------------------------------------------------- | ----------------------------------------------------- |
| `--admin-canvas`                                | `#F5F6F7`                                             | `#111315`                                             | App canvas                                            |
| `--admin-canvas-top`                            | `#FAFBFC`                                             | `#141619`                                             | Subtle top of canvas gradient                         |
| `--admin-link`                                  | `#2865A3`                                             | `#8DC8FF`                                             | Accessible links                                      |
| `--admin-row-fill`                              | `#FAFBFC`                                             | `#1E2227`                                             | Soft table and nested-row fill                        |
| `--admin-border-subtle`                         | `#E8EAED`                                             | `#2B3036`                                             | Dividers within grouped content                       |
| `--background`                                  | `#F5F6F7`                                             | `#111315`                                             | Semantic page background                              |
| `--foreground`                                  | `#17191D`                                             | `#F2F4F6`                                             | Primary text                                          |
| `--card`, `--popover`                           | `#FFFFFF`                                             | `#191C20`                                             | Panels and portal surfaces                            |
| `--card-foreground`, `--popover-foreground`     | `#17191D`                                             | `#F2F4F6`                                             | Panel text                                            |
| `--primary`                                     | `#17191D`                                             | `#F2F4F6`                                             | Main action and emphasis                              |
| `--primary-foreground`                          | `#FFFFFF`                                             | `#17191D`                                             | Main-action text                                      |
| `--secondary`, `--muted`, `--accent`            | `#EFF1F3`                                             | `#25292E`                                             | Quiet fills and hover states                          |
| `--secondary-foreground`, `--accent-foreground` | `#25282D`                                             | `#F2F4F6`                                             | Secondary/hover text                                  |
| `--muted-foreground`                            | `#59616B`                                             | `#B4BAC2`                                             | Secondary text                                        |
| `--border`                                      | `#E6E8EB`                                             | `#2D3238`                                             | Hairline borders                                      |
| `--input`                                       | `#D9DDE2`                                             | `#373D44`                                             | Input borders                                         |
| `--ring`                                        | `#C74634`                                             | `#FF8A78`                                             | Focus indicator                                       |
| `--destructive`                                 | `#B42318`                                             | `#FF8A78`                                             | Destructive action                                    |
| `--chart-1` … `--chart-5`                       | `#E5533D`, `#4387C5`, `#43A875`, `#D49A31`, `#8467C8` | `#FF8A78`, `#76B8F0`, `#76D6A4`, `#F0C36E`, `#B8A0F0` | Existing chart palette; no dashboard charts are added |
| `--sidebar`                                     | `#F5F6F7`                                             | `#111315`                                             | Sidebar canvas                                        |
| `--sidebar-foreground`                          | `#59616B`                                             | `#B4BAC2`                                             | Sidebar text                                          |
| `--sidebar-primary`                             | `#FFFFFF`                                             | `#191C20`                                             | Active nav background                                 |
| `--sidebar-primary-foreground`                  | `#17191D`                                             | `#F2F4F6`                                             | Active nav text                                       |
| `--sidebar-accent`                              | `#FFFFFF`                                             | `#25292E`                                             | Sidebar hover fill                                    |
| `--sidebar-accent-foreground`                   | `#25282D`                                             | `#F2F4F6`                                             | Sidebar hover text                                    |
| `--sidebar-border`                              | `#F5F6F7`                                             | `#111315`                                             | Blend sidebar into canvas                             |
| `--sidebar-ring`                                | `#C74634`                                             | `#FF8A78`                                             | Sidebar focus indicator                               |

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
| Main cards                       | `18px`   |
| Nested cards, data rows, dialogs | `14px`   |
| Buttons, inputs, controls        | `11px`   |
| Small chips and icon controls    | `8px`    |
| Status pills                     | `9999px` |

| Shadow               | Value                             |
| -------------------- | --------------------------------- |
| Card                 | `0 1px 2px rgb(16 24 40 / 4%)`    |
| Active sidebar item  | `0 1px 3px rgb(16 24 40 / 8%)`    |
| Floating menu/dialog | `0 12px 32px rgb(16 24 40 / 12%)` |

Dark mode uses the same radii, with low-opacity black shadows retained only where they help separate floating surfaces.

## Spacing and type scales

- Base spacing follows the existing Tailwind scale. Main content uses `24px` desktop gutters and `16px` mobile gutters; card padding is `20–24px`; related panels use `12–16px` gaps.
- Base text is `14px`, supporting text `13px`, and captions `12px` minimum. Headings are semibold. KPI values are `28px` semibold. Existing font stacks, including the Bangla font, remain unchanged.
- Bangla text keeps line height of at least `1.6`; no uppercase transform is applied. Latin headings may use slightly tighter tracking.
- Muted text is `#59616B` on light surfaces and `#B4BAC2` on dark surfaces; both are selected to retain WCAG AA contrast on their corresponding surfaces.

## Icons and motion

- Continue using Lucide. Admin icons use `1.5` stroke width, `18px` in navigation and `16px` inline.
- Color/background transitions are limited to `120–150ms`. Reduced-motion preferences disable these transitions.
- Keyboard interaction, focus order, focus visibility, labels, roles and accessibility attributes remain unchanged.

## Component rules

- The canvas is a barely tinted neutral gradient; cards are opaque surfaces with hairline borders and subtle shadows.
- Sidebar and top bar sit on the canvas. Active sidebar links are white/dark-surface pills; inactive labels remain muted. No navigation item or action is added.
- Primary buttons use near-black on light mode and white on dark mode; secondary buttons use a card surface and hairline border. Inputs are 40px high with a visible coral-accent focus ring.
- Tables retain sorting, selection, pagination and row actions. Header text is compact and muted; rows gain only a faint hover surface.
- Existing stat values remain unchanged and render in a single divided strip that becomes a 2×2 grid at narrow widths.
- Dialogs, dropdowns, tooltips, selects and Sonner toasts inherit theme variables through the root element, including when rendered into portals.
- No marketing dashboard widgets, global search, charts, new navigation or page-layout rearrangements are copied from the theme reference.
