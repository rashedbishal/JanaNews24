# R6 Audit — Comments, Newsletter, Advertising, and Analytics

This audit records the admin UI and data available before the R6 restyle. The phase changes presentation only; routes, permissions, form payloads, validation, selection limits, export behavior, and public rendering remain unchanged. No metrics, charts, columns, ad types, or records are invented.

## Comments

| Screen/component | Existing states and behavior |
| --- | --- |
| Moderation index | Status tabs for All and each status supplied by the controller, with count totals. The tabs preserve current search/article filters and use the current route. Existing states cover pending, approved, rejected, spam, and hidden. |
| Filters | Search by comment/name/email/article and an article ID field, applied explicitly through the existing Search button. Empty results show the existing filtered-empty message. |
| Comment row | Name, optional email, article title and ID, parent-comment reference, optional parent excerpt, full comment body, exact date/time, status text, checkbox (when moderation permission exists), and the inline `ModerationForm`. |
| Replies and authorship | A reply is indicated by `parent_id` and may include `parent_excerpt`; the page does not supply a nested reply collection. The row data has no reader/guest discriminator, so authorship cannot be reliably labeled as Guest or Reader. |
| Bulk selection | Select-one and select-page controls respect `bulk_limit`; excess selection produces the existing cap message. Bulk state includes destination status, moderation note, submit, validation/cap errors, and success-clears-selection behavior. There is no separate Clear action or floating bulk bar. |
| Moderation UI | The current row editor is an inline status select, optional note input, and Save button. It is not a dialog, and no separate quick-action icons or row menu are present. |
| Missing row details | There is no avatar image/type prop, article URL/slug, relative-time label, show-more state, or actual nested replies in the supplied page data. |

## Newsletter

| Screen/component | Existing states and behavior |
| --- | --- |
| Subscriber index | Header, permission-gated CSV download link, status select (all/active/pending/unsubscribed), email-or-name search, explicit Filter button, subscriber table, pagination, and empty state. |
| Table data | Email, nullable name, status label, consent date, confirmation date, and unsubscribe date are already present. The status values are `active`, `pending`, and `unsubscribed`; the active label is existing copy and is not changed to “confirmed.” |
| Export and privacy | CSV export is a regular generated download link with a Download icon and no client loading state. No token is rendered in the table or page. |
| Missing summary states | The page props contain no total/confirmed/pending/unsubscribed summary counts, so no KPI strip is rendered. |

## Advertising

| Screen/component | Existing states and behavior |
| --- | --- |
| Management page | Four stacked sections—Campaigns, Ad network, Advertisements, and Placement—with create forms when permitted and inline edit forms for current records. These are not tabs. |
| Campaigns | Name, advertiser, status select (draft/active/paused/completed), start/end date-time inputs, BDT budget input, advertisement count, update, and cascade-delete confirmation. |
| Networks | Network name, fixed provider value, optional publisher ID, active/inactive select, update, and delete confirmation. The current provider option is not a provider-picker list. |
| Advertisements | Title, type select with conditional fields for image banner, HTML code, and network unit, status, optional campaign, existing type hints, update, placement count, and delete confirmation. The shared `AdType` enum includes `video`, but the controller omits it from this page's options and the page has no video-specific field group or hint. |
| Image-ad data | Desktop/mobile media selectors receive IDs and original filenames only; there are no image URLs or preview props, and the fields do not use the media picker. |
| HTML ad | Existing code textarea and help text are present; the textarea is monospace. No additional sandbox policy or warning copy is present outside the existing translated hints. |
| Placements | Advertisement, placement key/registered dimensions, page type, start/end timestamps, display order, active/inactive select, update, and delete confirmation. The section includes existing setup instructions, size guidance, and phone guidance. |
| Permissions and errors | `canCreate`, `canEdit`, and `canDelete` control actions; server validation is surfaced through the existing toast handler and field errors. Forms retain their unsaved-change tracking. |
| Missing advertising states | The page does not provide tab navigation, row menus, dedicated status badges, date-range summary chips, read-only budget rows, ad thumbnail URLs, a placement-preview description per row, or section-specific empty-state messages. |

## Analytics

| Screen/component | Existing states and behavior |
| --- | --- |
| Analytics index | Fixed last-30-days summary copy; no range selector or loading prop/state. |
| Daily views | A custom DOM/CSS bar visualization for `views_by_day`, an accessible screen-reader table, date labels, and peak value. An empty array leaves the chart blank; there is no chart-specific loading state. |
| Top articles | Three lists (24 hours, 7 days, 30 days) with title, optional category/author, and view count; each has the existing “No views yet” empty message. |
| Breakdowns | Category, device, referrer, and author lists with view counts; each has the existing no-information empty message. |
| Chart stack | No charting library or shared chart component is used in this page; the chart is implemented with ordinary divs, inline bar heights, a title tooltip, and a screen-reader table. |
| Missing metrics | Props contain no KPI totals, deltas, chart series beyond daily views, device/referrer table ranks, or loading status. These will not be added. |

## Existing presentation styles to replace or refine

- Comments use individually bordered cards, pill-like filled links for status navigation, plain status text, an uncontained filter form, and an inline bordered moderation form. Bulk controls appear in normal document flow.
- Newsletter uses a flex filter form, a fixed-width horizontally scrolling table, generic row borders, plain status text, and an outline export button. Its current columns and table data must be retained.
- Advertising uses stacked bordered sections, muted create-form surfaces, individual bordered edit forms, native selects, and basic monospace HTML textarea styling. Delete confirmation copy and current cascade messages are already present.
- Analytics uses standard cards and lists with bottom borders, plain rank numerals, right-aligned values, and `bg-primary` daily-view bars. There are no chart-library defaults, axes, legends, or tooltip components to theme.

## R6 scope limits

R6 styles existing status/filter/selection/form/list states and the existing daily-view chart. It adds a local Clear action for bulk selection, localized relative timestamps derived from each existing `created_at` value, and tab navigation across the four existing advertising sections; advertising panels remain mounted while hidden so unsaved form state is preserved. Missing author-type data, nested replies, quick actions, export loading state, summary counts, row menus/previews, ad media URLs, and analytics ranges/loading/KPIs are not added as part of this visual restyle.
