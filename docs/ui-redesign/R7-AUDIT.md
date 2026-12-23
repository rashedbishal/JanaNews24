# R7 Audit — Settings, Accounts, Audit Logs, Notifications, and Errors

This audit records the admin screens and data available before the R7 restyle. Existing authorization, validation, form payloads, account protections, notification destinations, public error pages, and login-preview content remain authoritative.

## Personal settings

| Screen     | Existing states and behavior                                                                                                                                                                                                                                     |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Profile    | Name, email, phone, designation, and bio (500 characters) use the existing profile update form. Email verification messaging and resend action appear when required. Form validation is inline; unsaved-change tracking is active. No profile photo is supplied. |
| Password   | Current, new, and confirmation password fields use show/hide inputs. The shared rules checklist evaluates the new password and the form focuses the field with a validation error. Password text is never shared outside the inputs.                             |
| Appearance | Theme changes immediately through the appearance hook. The current component has three theme choices with Bangla-only labels; interface language is controlled separately by the admin top-bar locale toggle.                                                    |

## Site settings

The page has nine groups: Site, Contact, Social, SEO, Uploads, Comments, Display, Static pages, and Login page. The Login page group is shown only when the user can edit settings. Group state is kept locally; saving submits only the active group, while changes to other groups remain unsaved. Validation and server errors are group-scoped. Users without edit permission can view the regular groups through a disabled fieldset; the Login page group is hidden.

| Group                  | Existing fields and states                                                                                                                                                                                                                                                                                                                                         |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Site                   | Site name/tagline, logo media picker, and a backup download shown only when permitted.                                                                                                                                                                                                                                                                             |
| Contact / Social / SEO | Contact information, social URLs, metadata and robots rules, character limits/counters, and field errors.                                                                                                                                                                                                                                                          |
| Uploads                | Editable image/video limits; server diagnostics for PHP, storage, disk, chunking, and sessions; conditional warnings; a permission/table-gated upload self-test with running, success, and error states. The current warning markup nests list items.                                                                                                              |
| Comments / Display     | Comment enablement, numeral selection, and secondary-calendar preference.                                                                                                                                                                                                                                                                                          |
| Static pages           | Four page choices, title input, TipTap editor, and validation errors.                                                                                                                                                                                                                                                                                              |
| Login page             | Separate dirty/save/discard behavior, image media picker, size warning, draggable/keyboard-operable focal crop, zoom, device switcher, and device previews rendered with the real `LoginShell`. Focal X/Y numeric inputs and the 3×3 quick-position grid have translations but are not rendered. Preview frames currently have no dedicated neutral-bezel styling. |

## Admin accounts

The super-admin-only module lists all accounts in one table. The index has no filters, separates no super-admin records, and receives no last-login timestamp. Editing and creating use shared profile and permission forms; password reset, activate/deactivate, delete, and confirmation protections are available on the edit screen.

The permission catalogue is grouped by module. Selecting a permission automatically selects prerequisites; prerequisites used by a selected permission are disabled, but have no explicit reason or `aria-disabled` explanation. Sensitive permissions have a warning label. Group selection counts, per-group select-all controls, a sticky selected-count summary, and the empty-permissions warning are absent. The manager enforces existing super-admin/self/last-active-super-admin protections; R7 must not weaken them.

## Audit logs

The index has user, action, entity-type, and date-range filters with pagination. Rows show exact date/time, actor, raw action, entity type and ID, and a Details link. The detail page shows metadata and old/new JSON values in a horizontally scrolling table. Unknown historical actions are already displayed raw. There are no relative-time labels, initials tiles, action-tint mapping, compact entity chips, or wrapping code cards.

## Notifications

The admin bell shows the unread count and up to five unread notifications, refreshes the summary every 60 seconds, and marks one notification read before following its staff-page URL. The menu has no Mark all as read action. The summary contains ID, title, message, and sanitized internal URL, but omits the already available action type and creation time. The full page shows all notifications, exact dates, individual read/open actions, a mark-all action, pagination, and an empty state; it has no All/Unread tabs or type field in its current page item type.

## Errors and limited dashboard

The permission middleware renders an admin 403 page with the server message and a dashboard link. Admin 404/500 responses currently use the public error pages; public 404/500 behavior must remain unchanged. The admin ErrorBoundary fallback is inside the admin shell but offers only Reload. An admin with no dashboard widgets currently sees the page header and no welcome/empty card.

## R7 scope limits

- Keep all existing settings, permission gates, account protections, validation, and save semantics. Add presentation and only expose existing account/notification metadata where required by the UI.
- Keep static-page editor behavior and login-background preview content unchanged; only style its outer device frames.
- Keep public 404/500 pages and public rendering unchanged.
- Do not add analytics, account data, notification categories, or other unsupported records. Unknown actions/types remain visible raw and use neutral styling.
