# UI redesign changelog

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
