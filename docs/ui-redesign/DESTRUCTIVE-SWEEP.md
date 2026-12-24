# Admin destructive-control sweep

The sweep covers admin TSX pages, shared admin components, and the admin-only
theme overrides in `resources/css/app.css`. The shared Button, Badge, Alert,
and DropdownMenu primitives keep their default rendering; the correction is
scoped to `.admin-theme`.

## Treatment

- Primary destructive confirmations and destructive submission buttons use a
  solid red surface with white text. Hover and pressed states use the darker
  solid danger tokens.
- Row-level remove/delete buttons and destructive status badges use the soft
  danger surface, foreground, and border tokens.
- Destructive alerts and menu items use the soft treatment, including their
  icons and focused state.
- Disabled controls retain the shared disabled behavior. Focused destructive
  buttons use the theme-specific danger focus token.

## Reviewed surfaces

The code search covered all `destructive` button variants, destructive Badge
and Alert variants, destructive dropdown items, and direct destructive text or
surface utilities under `resources/js/pages/admin`, `resources/js/components/admin`,
and `resources/js/layouts/admin-layout.tsx`.

The review includes the homepage section and item actions, advertising,
comments, articles, categories, tags, contributors, galleries, external videos,
media, admin accounts, shared confirmation dialogs, and inline validation
messages. Error copy and validation text are not action controls and retain the
normal theme's semantic destructive text color.

`resources/js/pages/admin/homepage/index.tsx` uses the solid treatment for
“Delete section”; its item-level “Remove” remains a secondary soft action.
Other destructive confirmations continue to use their existing behavior and
are restyled through the shared admin-scoped Button variant.

## Contrast

The regression test calculates contrast from the actual light and dark CSS
tokens. Solid action text and soft destructive text each meet 4.5:1. The focus
ring meets 3:1 against the card surface. The token table and measured values
are maintained in `DESIGN_SYSTEM.md`.

## Follow-up review

When a new destructive control is introduced, check its normal, hover, pressed,
disabled, and keyboard-focus states in both themes. Keep destructive emphasis
for irreversible confirmations; use the soft treatment for row actions.
