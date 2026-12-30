# Frontend Testing Results

Use this document as the running record for the manual frontend test pass. Add
one entry for each confirmed issue, then link the issue to the checklist item
in [FRONTEND_TESTING.md](./FRONTEND_TESTING.md).

## Entry protocol

For this manual-testing phase, every session must report progress after every
tester action: completed checkboxes, remaining checkboxes, current phase,
recent blocker, and a preliminary remaining-working-days estimate based on the
actual rolling pace.

## Session startup and handoff protocol

At the start of a future JanaNews24 session, the AI or human tester must first
offer a choice rather than starting work automatically:

1. Continue frontend manual testing.
2. Continue frontend development/fixes.
3. Work on a separate task.
4. Review status only.

If manual testing is selected, read this document, `FRONTEND_TESTING.md`,
`FRONTEND_AUTOMATION.md`, and `FRONTEND.md`. Resume from the "Manual testing
progress" section and guide exactly one next item or one small related group.
Do not run automated suites unless the developer explicitly requests a rerun.

Evidence prompts must follow explicit instructions. Do not ask a tester to
"create a broad admin" or "check permissions" without first listing exact URLs,
button names, fields, values, role, grant-selection method, sign-out/sign-in
steps, and the Pass/Fail/Blocked condition.

- Start with the checklist item's exact number and write `Passed`, `Failed`,
  `Blocked` or `Resolved` in the status field.
- Include the date, environment, tester, commit and browser/device when known.
- Record only confirmed evidence. Do not mark a manual item passed because an
  automated test has passed unless the item is also explicitly retained as a
  manual or subjective check.
- For a failure, include an owner, severity, reproduction evidence, impact and
  an exact retest step. For a backend or dependency blocker, name the owner
  and dependency instead of describing it as an application failure.
- Update the matching checkbox and milestone tracker in
  [FRONTEND_TESTING.md](./FRONTEND_TESTING.md) after a retest is confirmed.
- Add a session row to Chapter 16 in the checklist after each meaningful test
  session, including sessions that found no defects.

## Test session

| Field           | Value                                                          |
| --------------- | -------------------------------------------------------------- |
| Environment     | Shared development project switched to `jananews_test_saadman` |
| Application URL | `http://192.168.0.113:8000`                                    |
| Database        | `jananews_test_saadman` on `192.168.0.108:3306`                |
| Tester          | Owner                                                          |
| Date            | 2026-12-23                                                     |
| Browser/device  | N/A — environment verification                                 |

## Session entries

### 1.1.1 — Private manual-testing database

| Field    | Details                                                                                                        |
| -------- | -------------------------------------------------------------------------------------------------------------- |
| Status   | Passed                                                                                                         |
| Date     | 2026-12-23                                                                                                     |
| Evidence | `APP_ENV=local`, `DB_DATABASE=jananews_test_saadman`, and `APP_URL=http://192.168.0.113:8000`.                 |
| Scope    | The manual-testing database is local to the owner's testing copy and is separate from the Playwright database. |
| Result   | Passed; do not use the shared production database or reset `jananews_test_saadman`.                            |

### 1.1.3 — Private storage

| Field             | Details                                                                                                                                                  |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status            | Passed                                                                                                                                                   |
| Date              | 2026-12-23                                                                                                                                               |
| Terminal evidence | `storage/app/private` exists and is writable.                                                                                                            |
| Browser evidence  | The Login page settings opened, a test image was selected and saved, remained selected after reload, and appeared on `/admin/login`; no errors occurred. |
| Result            | Passed.                                                                                                                                                  |

### 1.1.4 — Media disk and public `/media` link

| Field             | Details                                                                                                                       |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Status            | Passed                                                                                                                        |
| Date              | 2026-12-23                                                                                                                    |
| Terminal evidence | Both `public/storage` and `public/media` links already existed. `public/media` points to `storage/app/media`.                 |
| CMS evidence      | The test upload opened in the media list through View.                                                                        |
| Public evidence   | `http://192.168.0.113:8000/media/2026/12/3cda7720-5c18-4542-8341-ac1f719ead0a.webp` opened successfully in a new browser tab. |
| Cleanup           | The test image was deleted.                                                                                                   |
| Result            | Passed.                                                                                                                       |

### 1.1.9 — Development server restart

| Field    | Details                                                                                                                                 |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Status   | Passed                                                                                                                                  |
| Date     | 2026-12-23                                                                                                                              |
| Evidence | The owner restarted the development process using `npm run dev` plus `php artisan serve`; the application loaded and the assets worked. |
| Scope    | The equivalent dev-process restart was used instead of `composer dev`.                                                                  |
| Result   | Passed.                                                                                                                                 |

### 1.1.11 — Laravel queue worker

| Field    | Details                                                                                             |
| -------- | --------------------------------------------------------------------------------------------------- |
| Status   | Passed                                                                                              |
| Date     | 2026-12-24                                                                                          |
| Evidence | A continuous `php artisan queue:work --tries=3` worker was running and processed jobs successfully. |
| Scope    | Notifications, view tracking and upload work                                                        |
| Result   | Passed.                                                                                             |

### 1.1.12 — Laravel scheduler

| Field    | Details                                                                                                                                  |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Status   | Passed                                                                                                                                   |
| Date     | 2026-12-24                                                                                                                               |
| Evidence | `php artisan schedule:work` stayed active and ran `articles:publish-due` successfully at 09:23 and 09:24, each completing without error. |
| Scope    | Scheduled publishing                                                                                                                     |
| Result   | Passed.                                                                                                                                  |

### 1.2.3 — Unverified reader account

| Field          | Details                                                                                                                                                            |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Status         | Passed                                                                                                                                                             |
| Date           | 2026-12-24                                                                                                                                                         |
| Evidence       | Registered or identified `lamiarahmanatushi@gmail.com` in `jananews_test_saadman`; `/account` and `/account/bookmarks` both redirected to `/account/verify-email`. |
| Browser/device | Chromium                                                                                                                                                           |
| Result         | Passed: unverified-reader profile and bookmark access are blocked.                                                                                                 |

### 1.2.4 — Active super admin

| Field          | Details                                                                                                                               |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Status         | Passed                                                                                                                                |
| Date           | 2026-12-24                                                                                                                            |
| Evidence       | `super_admin@jananews.test` was active in `jananews_test_saadman`, signed in, opened `/admin`, and could access `/admin/admin-users`. |
| Browser/device | Chromium                                                                                                                              |
| Result         | Passed.                                                                                                                               |

### 1.2.5 — Broad-grants admin

| Field          | Details                                                                                                                                                                        |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Status         | Passed                                                                                                                                                                         |
| Date           | 2026-12-24                                                                                                                                                                     |
| Evidence       | `broad_admin_manual@jananews.test` was active with role `admin`; `/admin`, `/admin/articles`, `/admin/media`, and `/admin/categories` opened. `/admin/admin-users` was denied. |
| Browser/device | Chromium                                                                                                                                                                       |
| Result         | Passed.                                                                                                                                                                        |

### 1.2.6 — View-only admin

| Field          | Details                                                                                                                                                                                  |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status         | Passed                                                                                                                                                                                   |
| Date           | 2026-12-24                                                                                                                                                                               |
| Evidence       | `view_admin_manual@jananews.test` was active with view-only grants; representative list pages opened, mutation controls were unavailable or denied, and `/admin/admin-users` was denied. |
| Browser/device | Chromium                                                                                                                                                                                 |
| Result         | Passed.                                                                                                                                                                                  |

### 1.2.7 — Admin account with no module grants

| Field          | Details                                                                                                                                                                                                                                                                                                                                   |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status         | Passed                                                                                                                                                                                                                                                                                                                                    |
| Date           | 2026-12-26                                                                                                                                                                                                                                                                                                                                |
| Evidence       | `no_grants_admin_manual@jananews.test` loaded `/admin` and `/admin/personal-settings`. `/admin/articles`, `/admin/media`, `/admin/categories`, `/admin/admin-users`, and `/admin/settings` all returned 403. The `/admin/profile` reference in the checklist was incorrect; the live profile/password page is `/admin/personal-settings`. |
| Browser/device | Chromium                                                                                                                                                                                                                                                                                                                                  |
| Result         | Passed.                                                                                                                                                                                                                                                                                                                                   |

### 1.2.8 — Create permission dependency (AA-07)

| Field          | Details                                                                                                                                                                                                                                                                                                                                                                                                                   |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status         | Passed                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Date           | 2026-12-26                                                                                                                                                                                                                                                                                                                                                                                                                |
| Evidence       | `edit_noview_manual@jananews.test` saved with `View article list and details` plus `Create articles`. The account form automatically added `articles.view` as the required dependency for `articles.create`; no mutation-only grant was retained. `/admin`, `/admin/personal-settings`, `/admin/articles`, and `/admin/articles/create` loaded. `/admin/media`, `/admin/admin-users`, and `/admin/settings` returned 403. |
| Browser/device | Google Chrome; Linux desktop                                                                                                                                                                                                                                                                                                                                                                                              |
| Result         | Passed.                                                                                                                                                                                                                                                                                                                                                                                                                   |

### 1.2.9 — Deactivated staff account

| Field          | Details                                                                                                                                                                                                                                                                                           |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status         | Passed                                                                                                                                                                                                                                                                                            |
| Date           | 2026-12-26                                                                                                                                                                                                                                                                                        |
| Evidence       | `inactive_manual@jananews.test` was active and could open `/admin`; after super-admin deactivation, its open session redirected to `/admin/login` on the next request. A subsequent sign-in was denied with `These credentials do not match our records.`, the same response as a wrong password. |
| Browser/device | Google Chrome; Linux desktop                                                                                                                                                                                                                                                                      |
| Result         | Passed.                                                                                                                                                                                                                                                                                           |

### 1.2.10 — Test email inbox

| Field          | Details                                                                                                                                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Status         | Blocked                                                                                                                                                                                          |
| Date           | 2026-12-26                                                                                                                                                                                       |
| Evidence       | Live registration, verification, reset and notification delivery require an SMTP/live inbox. The current manual environment uses `MAIL_MAILER=log`, so it does not deliver mail to a real inbox. |
| Browser/device | Not applicable                                                                                                                                                                                   |
| Dependency     | Live production email service and test inbox                                                                                                                                                     |
| Retest         | Retest after deployment or when a dedicated SMTP test inbox is configured.                                                                                                                       |

### 1.3.1 — Phone portrait

| Field          | Details                                                                                                                                                                                                                                                                                           |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status         | Passed                                                                                                                                                                                                                                                                                            |
| Date           | 2026-12-26                                                                                                                                                                                                                                                                                        |
| Evidence       | Chromium device emulation at 360×800 passed for the public homepage, `/latest`, `/search`, articles, reader login and admin login. The admin login intentionally shows only the login form on mobile, with no image container below it. Tickers, overflow, menus and controls worked as intended. |
| Browser/device | Google Chrome; Linux desktop; Chrome device emulation 360×800                                                                                                                                                                                                                                     |
| Result         | Passed in emulation. Real-phone verification remains a separate browser-matrix item.                                                                                                                                                                                                              |

### F-022 — Admin account form layout and field requirement labels

| Field    | Details                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status   | Resolved                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Severity | Medium                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Area     | Admin account create/edit form / shared CMS form fields                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Evidence | The create-account form placed profile, permissions and password cards in uneven columns; optional fields had no optional label; required fields did not consistently show required markers.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Fix      | Create mode uses profile/password cards side by side with permissions full width; phone mode stacks Profile, Password, then Permissions. Edit mode stacks Profile then full-width Permissions. The email/phone rule is shown once below the Profile heading instead of inside a field row. Shared `FormField` components show `*` for required fields and `(optional)` for optional fields. Sensitive permission entries visibly say Sensitive. At 1023px and below, Profile fields use one column. At 639px and below, account fields are width-constrained, the topbar hides brand/theme/notification controls where needed, permission summaries stack, permission legend text wraps fully instead of truncating, permission rows use one column, and save controls wrap. |
| Retest   | Resolved on 2026-12-24 at 320px: designation, topbar controls, full permission text, edit layout and page overflow all passed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |

### F-023 — Mobile admin-users block and dropdown overflow

| Field    | Details                                                                                                                                                                                                                                         |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status   | Resolved                                                                                                                                                                                                                                        |
| Severity | High                                                                                                                                                                                                                                            |
| Area     | Admin users index / topbar account menu / notification menu / action dropdowns                                                                                                                                                                  |
| Evidence | At 320px, the super-admin block and account dropdown layouts exceeded or misaligned with the viewport; account and notification dropdowns could render outside the page.                                                                        |
| Fix      | Super-admin and regular account cards use responsive mobile grids and contained identity text. Topbar account trigger is 320px-safe. Mobile account, notification and row-action menus are Radix-popper-aware, viewport-bound, and no-overflow. |
| Retest   | A focused Playwright 320px test passed; manual live measurement found no page overflow and account/notification/row dropdowns within viewport bounds.                                                                                           |

### F-024 — Super-admin block wrapping and uncarded regular admins

| Field    | Details                                                                                                                                                                                                                                                                                                        |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status   | Resolved                                                                                                                                                                                                                                                                                                       |
| Severity | Medium                                                                                                                                                                                                                                                                                                         |
| Area     | Admin users index / mobile super-admin and regular-admin cards / topbar dropdowns                                                                                                                                                                                                                              |
| Evidence | At 320px, the super-admin identity collapsed or wrapped unnaturally, regular admin rows had no visible card background, and dropdown origins were not polished.                                                                                                                                                |
| Fix      | Super-admin accounts use a full-width mobile stack with a contained identity column, role and status. Regular admin mobile rows use bordered card backgrounds and shadows. Account and notification dropdowns use Radix collision-aware positioning with a 6px notification gap and a compact account trigger. |
| Retest   | Live 320px Chromium verified full identity width, regular card backgrounds, bounded dropdowns and a 6px notification gap. Focused Playwright passed.                                                                                                                                                           |

### 1.1.10 — Vite, hot reload, CSS and CSP

| Field          | Details                                                                                                                                                                                                                                                                                               |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status         | Passed in browser retest                                                                                                                                                                                                                                                                              |
| Date           | 2026-12-24                                                                                                                                                                                                                                                                                            |
| Evidence       | Clean browser at `http://192.168.0.113:8000` reported ReactDOMClient `createRoot()` being called on an existing container and an SSR hydration mismatch in the public desktop navigation. Server-rendered and client-rendered navigation classes differed for `DesktopNavigationItem` and `MoreMenu`. |
| Browser/device | Chromium, public `/` page                                                                                                                                                                                                                                                                             |
| Retest         | Hard-refresh `/`; confirm no `createRoot()` reuse warning or hydration mismatch is logged, and confirm styles and hot reload remain usable.                                                                                                                                                           |
| Retest result  | Passed: no duplicate `createRoot()` or hydration mismatch warning remained.                                                                                                                                                                                                                           |

### F-019 — Public homepage SSR hydration mismatch

| Field    | Details                                                                                                                                                                                   |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status   | Resolved                                                                                                                                                                                  |
| Severity | Medium                                                                                                                                                                                    |
| Area     | Public homepage / SSR hydration / desktop navigation                                                                                                                                      |
| Evidence | Chromium logged ReactDOM `createRoot()` reuse and hydration mismatch. The server/client diff showed navigation item and more-menu classes changing between SSR HTML and client rendering. |
| Impact   | Public hydration is unstable and can introduce visual or console regressions.                                                                                                             |
| Owner    | Frontend                                                                                                                                                                                  |
| Retest   | Hard-refresh `/` in Chromium and confirm both the duplicate-root warning and hydration mismatch are absent.                                                                               |

### F-020 — Breaking/headline strip scrolling becomes laggy

| Field         | Details                                                                                                                                                                                           |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status        | Resolved                                                                                                                                                                                          |
| Severity      | Medium                                                                                                                                                                                            |
| Area          | Public homepage / breaking and headline strip (3.1.6)                                                                                                                                             |
| Evidence      | The owner observed that the breaking/headlines bar becomes laggy and unsmooth while scrolling, rather than retaining normal speed unaffected by page scroll and only pointer hover/drag behavior. |
| Impact        | Core public ticker motion is difficult to perceive and differs from the intended continuous motion.                                                                                               |
| Owner         | Frontend                                                                                                                                                                                          |
| Retest        | Scroll the homepage up and down while the ticker is moving; confirm normal unaffected motion speed and no lag or stutter.                                                                         |
| Retest result | Passed: the breaking/headline strip remained smooth and normal-speed while scrolling.                                                                                                             |

### F-021 — Unverified reader can open profile and bookmarks

| Field    | Details                                                                                                                                                                          |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status   | Resolved                                                                                                                                                                         |
| Severity | High                                                                                                                                                                             |
| Area     | Reader account verification / protected routes                                                                                                                                   |
| Evidence | Before the fix, the unverified reader `lamiarahmanatushi@gmail.com` could open `/account` and `/account/bookmarks`.                                                              |
| Fix      | Applied the existing `EnsureReaderIsVerified` middleware to the reader profile, password, profile-update and bookmarks routes; verification notice and resend remain accessible. |
| Retest   | `/account` and `/account/bookmarks` now redirect to `/account/verify-email`.                                                                                                     |

## Findings

### F-001 — React hydration mismatch on the public homepage

| Field    | Details                                                                                                                                                                                                                                                 |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status   | Passed in browser retest                                                                                                                                                                                                                                |
| Severity | Medium                                                                                                                                                                                                                                                  |
| Area     | Public homepage / SSR hydration                                                                                                                                                                                                                         |
| Evidence | Browser console reported a React hydration mismatch. `HeaderSearch` received different generated IDs: server `_R_1hi_-list`, client `_R_669_-list`.                                                                                                     |
| Impact   | The page rendered, but the server and client DOM did not match. This can cause interactive attributes to behave unpredictably and should not remain in the console.                                                                                     |
| Cause    | `HeaderSearch` used React `useId()` for two known desktop/mobile instances. The Vite development client and SSR render path produced different internal `useId()` paths, so the server emitted `_R_1hi_-list` while the client expected `_R_669_-list`. |
| Fix      | Replaced the generated IDs with explicit stable IDs: `desktop-header-search-list` and `mobile-header-search-list`. The live HTML now contains the stable desktop ID.                                                                                    |
| Retest   | Hard-refresh the homepage with DevTools Console open. Confirm the hydration warning is gone, then focus the header search and verify suggestions, keyboard navigation and submission.                                                                   |

### F-002 — Test database initially lacked usable seeded application data

| Field      | Details                                                                                                                                                                                        |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status     | Resolved                                                                                                                                                                                       |
| Severity   | Test blocker                                                                                                                                                                                   |
| Area       | Test environment / seed data                                                                                                                                                                   |
| Evidence   | The application opened, but the tester reported that there was no visible data. Initial row counts were zero for users, articles, categories, media, site settings and readers.                |
| Impact     | Public pages, search, media previews and CMS workflows cannot be tested meaningfully without representative data and accounts.                                                                 |
| Resolution | The base seeders and `FakeDataSeeder` were run against `jananews_test`. The database now contains synthetic articles, media, readers, galleries, advertisements, categories and site settings. |

### F-003 — Related-articles sidebar had an internal scrollbar and was covered by the public header

| Field    | Details                                                                                                                                                                                       |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status   | Passed in browser retest                                                                                                                                                                      |
| Severity | Medium                                                                                                                                                                                        |
| Area     | Public article page / related-articles sidebar                                                                                                                                                |
| Evidence | The sidebar used `max-h-[calc(100svh-5rem)] overflow-y-auto`, which created a nested scrollbar. Its `top-16` offset did not account for the sticky masthead, breaking strip and notice strip. |
| Fix      | Removed the internal height/overflow limit and made the sticky top offset follow the measured visible public header height through `--public-related-top`.                                    |
| Retest   | Open an article with related articles, scroll the page, and confirm the sidebar has no internal scrollbar and is never hidden behind the public header strips.                                |

### F-004 — Search test was blocked by a non-matching term and a disconnected Vite session

| Field    | Details                                                                                                                                                                                                                                                                                                           |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status   | Passed in browser retest                                                                                                                                                                                                                                                                                          |
| Severity | Low for the application; test environment warning                                                                                                                                                                                                                                                                 |
| Area     | Public search / local development tooling                                                                                                                                                                                                                                                                         |
| Evidence | The query `সংবাদ` returned no results in the seeded database. Direct inspection found no published title containing that term, while `স্মার্টফোন` matched 4 published titles and `মানুষ` matched 36. The browser also reported that the Vite connection was lost and that its blob worker was blocked by the local CSP. |
| Retest   | Restart `composer run dev`, then search using `স্মার্টফোন`; results, navigation, empty state and console behavior passed. Treat the browser logger and React DevTools lines as informational.                                                                                                                        |

### F-005 — Bangla search highlighting separated a combining vowel mark

| Field    | Details                                                                                                                                |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Status   | Passed in browser retest                                                                                                               |
| Severity | Medium                                                                                                                                 |
| Area     | Public search result snippets                                                                                                          |
| Evidence | Highlighting a Bangla term could split the following combining vowel sequence, making words containing `ের` appear visually incorrect. |
| Fix      | Search highlighting now keeps trailing Unicode combining marks with the highlighted term and prefers longer terms first.               |
| Retest   | Search for `মানুষ` or `স্মার্টফোন` and confirm highlighted words remain correctly shaped, especially words containing `ের`.                 |

### F-006 — Public pagination displayed every page number

| Field    | Details                                                                                                                                               |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status   | Passed in browser retest                                                                                                                              |
| Severity | Low                                                                                                                                                   |
| Area     | Public search and listing pagination                                                                                                                  |
| Evidence | Pagination rendered all page numbers instead of keeping the first and last pages visible with ellipses.                                               |
| Fix      | Public pagination now renders a compact range with the first page, last page, nearby pages and ellipses, while preserving Previous and Next controls. |
| Retest   | On a multi-page result set, confirm compact ranges such as `1 2 3 … 7`, and confirm the range updates when moving to a middle or final page.          |

### Findings from building the automated suite (2026-12-23)

These were found by the new browser tests, not by manual testing. "Fixed" means the
frontend change is in the working tree and a test now guards it. Nothing has been
committed or pushed.

| ID    | Area             | Finding                                                                                                                                                                                                                                                                              | Status                                                                                                                           |
| ----- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| F-007 | CMS article form | Saving straight after typing the title posted an empty slug (the slug is made by a debounced request and the form has no slug field). The server refused it and nothing was shown: Save appeared to do nothing. The same happened after correcting a title: the old slug was posted. | Fixed: the form makes the slug before posting. Test: `cms-content`                                                               |
| F-008 | CMS article form | A title that gives an already used slug failed silently.                                                                                                                                                                                                                             | Fixed: the error shows on the title, translated. Test: `cms-content`                                                             |
| F-009 | CMS toasts       | The flash message toast repeated whenever the layout re-rendered, because the layout passed a freshly built object. The article form also toasted "saved" a second time.                                                                                                             | Fixed. Test: `cms-content` (one toast per save)                                                                                  |
| F-010 | Whole app        | A throttled request (429), an expired session (419) or maintenance (503) showed Laravel's raw English page in a modal; an offline click did nothing.                                                                                                                                 | Fixed: translated toast, with Reload for an expired session. Tests: `public-interactions`, `staff-auth`, `resilience`, unit test |
| F-011 | Build            | A Vitest file under `resources/js/pages/` was bundled into the production build (472 KB chunk).                                                                                                                                                                                      | Fixed: the page glob excludes tests. Test: `public-pages` (no `.test.` script is downloaded)                                     |
| F-012 | CMS profile      | Name, e-mail, phone and designation showed no limit though the server enforces 150/191/20/150.                                                                                                                                                                                       | Fixed: limits and counters. Test: `cms-system`                                                                                   |
| F-013 | Dialogs          | Closing a dialog opened from a plain button (media details, pickers) dropped focus on the page body.                                                                                                                                                                                 | Fixed in the shared dialog. Test: `accessibility`                                                                                |
| F-014 | Public a11y      | Category submenu toggles and category links on cards were under 24 px (WCAG 2.2 target size).                                                                                                                                                                                        | Fixed. Test: `accessibility` (axe `target-size`)                                                                                 |
| F-015 | Article a11y     | Text-size buttons had an accessible name that did not contain their visible label.                                                                                                                                                                                                   | Fixed: icon buttons with a name. Test: `accessibility`                                                                           |
| F-016 | Staff sign-in    | No skip link.                                                                                                                                                                                                                                                                        | Fixed. Test: `accessibility`                                                                                                     |
| F-017 | CMS contrast     | Gallery placeholder (light) and article SEO preview address (dark) failed contrast.                                                                                                                                                                                                  | Fixed. Test: `accessibility`                                                                                                     |
| F-018 | SEO              | The public pages did not advertise the RSS feed.                                                                                                                                                                                                                                     | Fixed. Test: `seo`                                                                                                               |

Backend and decisions (tests are marked `fixme`, see FRONTEND_AUTOMATION.md):

| ID     | Finding                                                                                                                                                                                                                 | Owner              |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| BE-06  | Article body pictures have no width/height, so they can shift the layout when they load.                                                                                                                                | Backend            |
| BE-07  | `PATCH /admin/locale` needs a signed-in user, so the language toggle on the staff sign-in page does nothing.                                                                                                            | Backend            |
| BE-08  | Staff forgot-password reveals whether an address has an account, and shows English text on a Bangla page.                                                                                                               | Backend            |
| BE-09  | The newsletter CSV export answers 500 when a subscriber has no name (`csvValue()` returns null).                                                                                                                        | Backend            |
| BE-10  | The "Digit type" setting is saved but never used by the public site.                                                                                                                                                    | Backend + frontend |
| OBS-01 | `/admin/pulse` needs `unsafe-eval`, which the Content-Security-Policy blocks.                                                                                                                                           | Owner/backend      |
| OBS-02 | CMS flash messages are Bangla only, so the English CMS shows Bangla toasts.                                                                                                                                             | Owner/backend      |
| OBS-03 | The comment moderation page opens on "Pending", and a search keeps that tab. Gallery and tag slugs must be typed (articles generate theirs). Staff sign-in keeps the password after a wrong attempt (readers clear it). | Owner              |
| OBS-04 | AA-07 checked: an account with `create`/`edit` but no `view` is denied everywhere; nothing leaks.                                                                                                                       | Closed             |
| OBS-05 | The colleague's MySQL refused one connection for a moment during a run; the app showed its 500 page correctly.                                                                                                          | Info               |

## Retest log

| Finding                               | Date       | Browser/device                            | Result   | Notes                                                                                                                                                      |
| ------------------------------------- | ---------- | ----------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F-001                                 | 2026-12-22 | Incognito browser at `192.168.0.113:8000` | Passed   | Hydration warning gone. Header suggestions appeared, Arrow Up/Down worked, selecting a suggestion navigated correctly, and no new console errors appeared. |
| F-019                                 | 2026-12-24 | Chromium at `192.168.0.113:8000`          | Resolved | Duplicate `createRoot()` call and public desktop-navigation SSR hydration mismatch passed after the Inertia boot guard fix.                                |
| F-020                                 | 2026-12-24 | Chromium at `192.168.0.113:8000`          | Resolved | Breaking/headline strip remained smooth and normal-speed while scrolling after viewport-pausing was removed.                                               |
| Playwright axe light-theme case       | 2026-12-24 | Chromium on Linux                         | Passed   | Isolated rerun passed 9/9 including setup; run predates the database guard.                                                                                |
| Playwright two-tab settings-save case | 2026-12-24 | Chromium on Linux                         | Passed   | Isolated rerun passed 9/9 including setup; run predates the database guard.                                                                                |
| F-002                                 |            |                                           |          |                                                                                                                                                            |
| F-003                                 | 2026-12-22 | Incognito browser at `192.168.0.113:8000` | Passed   | Related-articles sidebar had no internal scrollbar, stayed below the public header strips, and the article scrolled normally.                              |
| F-004                                 | 2026-12-22 | Incognito browser at `192.168.0.113:8000` | Passed   | Search was retested with `স্মার্টফোন`; results, navigation, empty state and console behavior passed after restarting Vite.                                    |
| F-005                                 | 2026-12-22 | Incognito browser at `192.168.0.113:8000` | Passed   | Bangla highlighting remained correctly shaped around combining marks such as `ের`.                                                                         |
| F-006                                 | 2026-12-22 | Incognito browser at `192.168.0.113:8000` | Passed   | Pagination showed compact ranges with first/last pages and updated correctly on middle and final pages.                                                    |

## Completed steps

| Step                                    | Result | Notes                                                                                                                                                                                                             |
| --------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 — Hydration and header search         | Passed | Hydration warning resolved; suggestions, keyboard navigation and selection worked without new console errors.                                                                                                     |
| 2 — Homepage smoke test                 | Passed | Logo, content, images, breaking/news strips, navigation and article opening all worked. No overflow, broken images or console errors were found.                                                                  |
| 3 — Public navigation and content pages | Passed | Navigation and article content worked. Related-articles sidebar was retested after the layout fix and remained visible without an internal scrollbar or header overlap.                                           |
| 4 — Public search and results           | Passed | Search results, result navigation, browser Back, empty state, compact pagination, Bangla highlighting and clean console passed. Noto Sans Bengali was also verified visually.                                     |
| 5 — Reader authentication               | Passed | Empty submission used browser-native required-field validation; wrong-password messaging, valid login, account redirect, session persistence, logout and access protection all passed without new console errors. |

## Manual testing progress

- Detailed checklist progress: **39 completed / 476 remaining** of 515 items.
- Current phase: **1 — Test Preparation**.
- Recently passed: **1.3.1 phone portrait viewport**.
- Next item: **1.3.2 phone large viewport**.
- Active blockers: **1.2.10 live email inbox**.
- Preliminary estimate: **10–20 working days**, recalculated from actual session pace.

- [ ] Environment and database verified.
- [x] Smoke test completed.
- [ ] Public pages completed.
- [ ] Reader flows completed.
- [ ] Staff authentication completed.
- [ ] CMS shell and permissions completed.
- [ ] CMS forms and media completed.
- [ ] Login background cropper completed.
- [ ] Responsive sweep completed.
- [ ] Accessibility sweep completed.
- [ ] Failure and recovery checks completed.
- [ ] Final sign-off completed.

## Automated testing progress

Historical full run: 2026-12-23, `npm run test:e2e`, Chromium on Linux. It used
the dedicated `jananews_e2e` database. The local `.env` now declares that value;
the colleague's copy overrides it with `jananews_e2e_crud`.

| Result                                              | Count                                              |
| --------------------------------------------------- | -------------------------------------------------- |
| Passed                                              | **217** (including 8 sign-in setups)               |
| Skipped (`test.fixme`, tracked backend/owner items) | 7                                                  |
| Failed                                              | 0                                                  |
| Flaky                                               | 2; both passed on retry and passed isolated reruns |
| Duration                                            | 13.9 minutes                                       |

The isolated reruns were 9/9 passing for the public/reader light-theme axe case
and 9/9 passing for the conflicting two-tab settings-save resilience case.

- [x] Unit/component suite passes: 104 passed, 17 intentionally skipped (gated audits).
- [x] `tsc`, `npm run i18n:check`, `vp check` (code; only the Markdown files under `docs/` are reported as unformatted) and Pint pass.
- [x] Browser suite covers the public site, reader and staff accounts, every CMS module, accessibility (axe WCAG 2.2 AA, keyboard, focus), network failure and SEO. Map: [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md).
- [ ] Re-run the browser suite against this copy's dedicated `jananews_e2e`
      database. The colleague's separate `jananews_e2e_crud` database must not be
      used for this environment.
- [ ] Still manual: real devices and browsers, screen readers, browser zoom as experienced, subjective visual quality, live e-mail, Core Web Vitals, production CSP (list in the automation document).
- [ ] The 7 skipped tests become active when their backend items (BE-06 to BE-10) and owner decisions are done.
