# JanaNews24 Frontend Manual Testing Checklist

Use this document to complete a full manual frontend pass before deployment. Check each item only after testing it in a browser. Record the browser, device or viewport, test account, date and any failure in the notes column or in the issue tracker.

This checklist covers the public portal, reader accounts, staff authentication, the CMS, responsive behavior, accessibility, media failures, performance and deployment readiness.

See [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md) for the automated
coverage map and the distinction between automated, mixed and manual-only
checks.

## Testing and tracking protocol

This is the duty of the tester and of every AI assistant continuing the pass:

- **Session choice is mandatory.** At session start, offer the developer a choice:
  (1) continue manual frontend testing, (2) continue frontend development/fixes,
  (3) work on a separate task, or (4) review status only. Wait for the developer's choice.
- **Manual testing is interactive.** Do not act as if the developer already knows the
  procedure. Give exact URLs, labels, values, accounts, roles, databases, browser/device
  setup and Pass/Fail/Blocked conditions before requesting evidence.
- **No unsolicited automation.** Never start `npm run test:e2e`, `npm run test`, Playwright,
  unit suites or browser suites merely because a manual session starts. Only run it when
  the developer explicitly requests that run or the project instructions separately require
  it for a development fix.
- **Session source of truth.** Read this document, `FRONTEND.md`,
  `FRONTEND_AUTOMATION.md`, and `FRONTEND_TESTING_RESULTS.md` before manual testing.
- **One step at a time.** Use the next unchecked detailed item unless the developer
  explicitly chooses another item or stops for a blocker.

- This document is the session-driving source of truth. At the start of every
  manual-testing session, read this protocol, the current Phase 1–15 tracker,
  [FRONTEND.md](./FRONTEND.md), [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md),
  and [FRONTEND_TESTING_RESULTS.md](./FRONTEND_TESTING_RESULTS.md).
- Continue the manual pass in this order: Test Preparation (Phase 1), Global
  checks, Public site, Reader accounts, Staff authentication, CMS shell and
  permissions, CMS content modules, CMS curation modules, CMS engagement and
  revenue, CMS system modules, Accessibility, Failure and recovery, Performance,
  SEO, and Final sign-off.
- Within a phase, use the checklist in numeric order: guide the tester through
  exactly one next item or one small related group, wait for the tester's
  observed result, then record the outcome before advancing.
- Before the result prompt for a manual item, give the tester a complete
  numbered instruction block: exact URL, exact button/link names, exact field
  labels and values, exact account/role/database, exact actions to perform,
  exact pages/controls to verify, and what result constitutes Pass, Fail, or
  Blocked. Do not use vague phrases such as "set broad permissions" or "check
  the relevant modules" without defining every selection and URL.
- Separate instructions from the evidence request. First explain what to do;
  only then ask for the observed result. Do not combine the instructions with
  an ambiguous result form that assumes the tester already knows the workflow.
- Do not repeat or hand-check an automated item unless the checklist explicitly
  marks it as manual-only or subjective. When it passes automation, retain it as
  completed only if the protocol explicitly accepts the automated result.
- After every tester action or reported outcome, update the live progress:
  total detailed checkboxes completed, remaining, current phase, and recent
  blockers. Report the phase/session's progress after every action.
- Estimate remaining time only from evidence: record completed items and elapsed
  testing sessions, calculate a rolling completion pace, and show a provisional
  range for remaining working days. Until enough sessions establish a pace, say
  the estimate is preliminary rather than presenting it as a deadline.
- For every result, ask for or record the exact checklist ID, pass/fail/block,
  date, environment, tester, commit, browser/device, test account, reproduction
  evidence, impact, owner and retest step. Use exact findings, not assumptions.
- Update [FRONTEND_TESTING_RESULTS.md](./FRONTEND_TESTING_RESULTS.md) immediately:
  add the pass/fail/block entry, update the matching checkbox only after
  confirmed evidence, and append one Chapter 16 test-record row after each
  meaningful session.
- Never mark an item passed because automation or a previous AI message passed
  it unless this checklist explicitly says that manual acceptance is not needed.
- The next unchecked item in the current phase is the only default next action.
  The tester may explicitly choose another order or stop for a blocker.

- Read this document, [FRONTEND.md](./FRONTEND.md), [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md),
  and [FRONTEND_TESTING_RESULTS.md](./FRONTEND_TESTING_RESULTS.md) before testing.
- Follow the four phases in [FRONTEND.md](./FRONTEND.md), not only the document
  chapter number, unless the tester explicitly chooses another order.
- Run the relevant automated suite first. Do not repeat an automated check by
  hand when the automation already covers it; retain the manual-only checks,
  real-device checks and subjective visual checks.
- Update a detailed checkbox only after there is browser, device or command
  evidence for that exact item. Add browser/device, test account and date when
  the evidence is manual.
- Use `Blocked` in the results record, rather than checked or failed, for an
  item waiting on a backend fix, owner decision, live mail service, deployed
  environment or other unavailable dependency. Do not mark it passed.
- Record every confirmed failure in `FRONTEND_TESTING_RESULTS.md`, link it to
  the exact checklist item and include severity, evidence, impact, resolution
  or next action, owner and retest steps.
- Update the high-level milestone checkbox only after all applicable detailed
  checks in that milestone are passed or have an explicitly accepted exception.
- Add a row to the Chapter 16 test record after each meaningful testing session.
- Preserve completed evidence and existing issue statuses. Do not silently
  delete a failed or blocked result when a later fix or retest occurs.

## Progress tracker

Mark a milestone complete only after its detailed checks below have been
verified. The running evidence and notes are recorded in
`docs/frontend/FRONTEND_TESTING_RESULTS.md`.

1. [ ] Test preparation
2. [ ] Global checks
3. [ ] Public site
4. [ ] Reader accounts
5. [ ] Staff authentication
6. [ ] CMS shell and permissions
7. [ ] CMS content modules
8. [ ] CMS curation modules
9. [ ] CMS engagement and revenue
10. [ ] CMS system modules
11. [ ] Accessibility pass
12. [ ] Failure and recovery testing
13. [ ] Performance and visual stability
14. [ ] SEO and public metadata
15. [ ] Final sign-off

The numbered tracker is the high-level progress view. The numbered section
headings and individual checkboxes below are the detailed test evidence for
each milestone.

## 1. Test preparation

### Environment

- [x] 1.1.1 — Confirm the test copy is private and is not using the shared production database.
- [x] 1.1.2 — Run `php artisan migrate` on the private test database.
- [x] 1.1.3 — Confirm `storage/app/private` exists and is writable.
- [x] 1.1.4 — Confirm the media disk and `/media` storage link work.
- [x] 1.1.5 — Confirm the database contains seeded public content, images, galleries, videos, staff accounts, permissions and reader accounts.
- [x] 1.1.6 — Confirm the test application is reachable from the test device using the LAN `APP_URL`.
- [x] 1.1.7 — Confirm `APP_URL` is not `localhost` when testing from another device.
- [x] 1.1.8 — Start the application with `composer dev`.
- [x] 1.1.9 — Restart `composer dev` after changing `resources/js/app.tsx` or another entrypoint.
- [x] 1.1.10 — Confirm the Vite dev server, hot reload and CSS load without CSP errors. **Passed on 2026-12-24 after removing duplicate Inertia boot and resolving the public SSR hydration mismatch.**
- [x] 1.1.11 — Confirm the Laravel queue worker is running when testing notifications, view tracking or uploads. **Passed on 2026-12-24: queue worker was running and processed jobs successfully.**
- [x] 1.1.12 — Confirm the Laravel scheduler is running when testing publishing, notice strips, notifications, analytics cleanup or upload cleanup. **Passed on 2026-12-24: `php artisan schedule:work` ran `articles:publish-due` successfully at 09:23 and 09:24.**
- [x] 1.1.13 — Record the test copy URL, commit, database name and test date.
- [ ] 1.1.14 — Run `npm run test:e2e` first and record the result. Items it covers (see FRONTEND_AUTOMATION.md) need no repeat by hand.
- [x] 1.1.15 — Confirm this copy uses only `jananews_e2e` for automation and `jananews_test_saadman` for manual testing; the colleague's copy uses `jananews_e2e_crud`.

### Required accounts

- [x] 1.2.1 — Anonymous browser with no existing cookies.
- [x] 1.2.2 — Verified reader account.
- [x] 1.2.3 — Unverified reader account. **Passed on 2026-12-24: `lamiarahmanatushi@gmail.com` was redirected to `/account/verify-email` from both `/account` and `/account/bookmarks`.**
- [x] 1.2.4 — Active `super_admin` account. **Passed on 2026-12-24: `super_admin@jananews.test` opened `/admin` and `/admin/admin-users` in the manual database.**
- [x] 1.2.5 — Active `admin` account with broad grants. **Passed on 2026-12-24: `broad_admin_manual@jananews.test` opened dashboard, articles, media and categories; `/admin/admin-users` was denied.**

    **Exact setup for 1.2.5**
    1. Confirm the manual browser database is `jananews_test_saadman`; never use
       the Playwright database or `jananews_test`.
    2. Sign in at `/admin/login` as the active manual super admin.
    3. Open `/admin/admin-users`.
    4. Click **Create Admin** or the page's create/add button.
    5. Enter a unique account name, for example `Broad Manual Admin`.
    6. Enter a unique manual-database email, for example
       `broad_admin_manual@jananews.test`. Leave the phone field empty.
    7. Fill designation and bio only if desired; they are optional for this test.
    8. Set **Role** to `admin`, not `super_admin`.
    9. In **Permissions**, click **Select all permissions**. This grants every
       module permission available to an admin, not super-admin account
       management. Do not select `super_admin`; do not leave any permission group
       accidentally cleared.
    10. Enter password `Strong-password-123!` and the same value again in
        **Password Confirmation**.
    11. Click **Create Account** or the form's final create/save button.
    12. Confirm the account appears in `/admin/admin-users` as role `admin`,
        active, with broad permissions recorded.
    13. Sign out, then sign in with the new email and password.
    14. Open `/admin` and confirm the dashboard loads.
    15. Open at least these routes:
        `/admin/articles`, `/admin/media`, `/admin/categories`,
        `/admin/admin-users` should remain denied because account management is
        reserved for `super_admin`.
    16. Stop and record the exact account email, browser/device, pages that opened,
        and the expected `/admin/admin-users` denial.

    **Pass condition:** the account is active, role `admin`, has broad module
    grants, opens `/admin` and representative module pages, and cannot open
    `/admin/admin-users`. **Fail:** the account is not active or correctly
    assigned; broad module pages are denied unexpectedly; or account management
    is accessible.

- [x] 1.2.6 — View-only `admin` account. **Passed on 2026-12-24: `view_admin_manual@jananews.test` opened list pages, mutation controls were unavailable or denied, and `/admin/admin-users` was denied.**

    **Exact setup for 1.2.6**
    1. Confirm the manual browser database is `jananews_test_saadman`.
    2. Sign in at `/admin/login` as the active manual super admin.
    3. Open `/admin/admin-users` and click **Create Admin** or the create/add button.
    4. Enter Name `View Only Manual Admin`.
    5. Enter Email `view_admin_manual@jananews.test`; leave Phone blank.
    6. Leave optional Designation and Bio empty.
    7. Set Role to `admin`, not `super_admin`.
    8. In Permissions, first click **Clear all permissions**.
    9. Select only permissions whose names end in `.view`. Do not select create,
       edit, delete, moderation, export, settings.edit, or any admin-account grant.
    10. Enter Password `Strong-password-123!` and the same value again under
        **Password Confirmation**.
    11. Click **Create Account** or the form's final create/save button.
    12. Sign out and sign in with `view_admin_manual@jananews.test` and
        `Strong-password-123!`.
    13. Open `/admin/articles`, `/admin/media`, `/admin/categories`, and
        `/admin/comments`; confirm index/list pages open.
    14. Open an article create/edit URL or use the visible controls; confirm no
        create, edit, delete or publish controls are shown and direct URL access
        returns authorization denial.
    15. Try `/admin/admin-users`; confirm it remains denied.

    **Pass condition:** role is `admin`, only `.view` grants are assigned, list
    pages open, mutation/create/edit/delete controls are unavailable, and
    `/admin/admin-users` remains denied.

- [x] 1.2.7 — Admin account with no module grants.

    **Exact setup for 1.2.7**
    1. Confirm the manual database is `jananews_test_saadman`.
    2. Sign in as the active manual super admin.
    3. Open `/admin/admin-users` and click **Create Admin**.
    4. Enter Name `No Grants Manual Admin`.
    5. Enter Email `no_grants_admin_manual@jananews.test`; leave Phone blank.
    6. Leave optional Designation and Bio empty.
    7. Set Role to `admin`, not `super_admin`.
    8. In Permissions, click **Clear all permissions** and confirm `0 permissions selected`.
    9. Enter Password `Strong-password-123!` and the same value in
       **Password Confirmation**.
    10. Click **Create Account**.
    11. Sign out and sign in with `no_grants_admin_manual@jananews.test` /
        `Strong-password-123!`.
    12. Confirm `/admin` and `/admin/personal-settings` load; the profile and
        password-changing page is the Personal Settings page.
    13. Directly open `/admin/articles`, `/admin/media`, `/admin/categories`,
        `/admin/admin-users`, and `/admin/settings`; each must be denied or show
        the designed 403/no-access state.

    **Pass condition:** role is `admin`, permissions are exactly zero, dashboard,
    profile/password remain usable, and all module routes/admin-account routes are denied.

- [x] 1.2.8 — Admin account with `create` or `edit` but no `view` grant, for AA-07.

    **Exact setup for 1.2.8**
    1. Confirm the manual database is `jananews_test_saadman`.
    2. Sign in as the active manual super admin.
    3. Open `/admin/admin-users` and click **Create Admin**.
    4. Enter Name `Edit No View Manual Admin`.
    5. Enter Email `edit_noview_manual@jananews.test`; leave Phone blank.
    6. Leave optional Designation and Bio empty.
    7. Set Role to `admin`, not `super_admin`.
    8. Click **Clear all permissions** and confirm `0 permissions selected`.
    9. Select `articles.create` or `articles.edit` only. Do not manually select
       `articles.view`.
    10. Enter Password `Strong-password-123!` and the same value under
        **Password Confirmation**.
    11. Click **Create Account**.
    12. If the form or server automatically adds `articles.view` as a required
        dependency, record that state. This is the expected safe behavior and is
        a pass for the permission-dependency rule.
    13. Sign out and sign in with `edit_noview_manual@jananews.test` /
        `Strong-password-123!`.
    14. Open `/admin`, `/admin/personal-settings`, `/admin/articles`, and
        `/admin/articles/create`; also try `/admin/media`, `/admin/admin-users`,
        `/admin/settings`, and direct article-edit URLs if one is available.
    15. Confirm the dashboard, personal settings and profile/password area remain
        accessible only to personal-account areas. The account must not see or
        enter any module represented by a mutation permission without its view grant.

    **Pass condition:** the saved account must not retain `articles.create` or
    `articles.edit` without `articles.view`. The dependency UI/server may add
    `articles.view` automatically; in that case the account may use the article
    list and create/edit routes permitted by its saved grants, while unrelated
    modules and `/admin/admin-users` remain 403.

- [x] 1.2.9 — Deactivated staff account.

    **Exact setup for 1.2.9**
    1. Confirm the manual database is `jananews_test_saadman`.
    2. Sign in as the active manual super admin.
    3. Open `/admin/admin-users`.
    4. Create or reuse an account that will not be needed later. If creating it,
       use Name `Inactive Manual Admin`, Email
       `inactive_manual@jananews.test`, Password `Strong-password-123!`,
       Role `admin`, and clear all permissions.
    5. Sign out and verify the new account can sign in to `/admin/login`.
    6. Open at least `/admin` and `/admin/personal-settings`, then leave that
       staff browser signed in.
    7. In a separate browser window or browser profile, sign in as the manual
       super admin.
    8. Open `/admin/admin-users`, find `inactive_manual@jananews.test`, open its
       edit page, and click **Deactivate account**.
    9. Confirm the deactivation confirmation if one appears.
    10. Return to the staff browser that was already signed in.
    11. Navigate to `/admin/personal-settings` or refresh `/admin`.
    12. The next request must end the session and redirect to `/admin/login`, or
        return the designed inactive-account/no-access response.
    13. In that browser or an incognito window, sign in again with
        `inactive_manual@jananews.test` and `Strong-password-123!`.
    14. Confirm login is denied. Record whether the inactive-account message is
        identical to the wrong-password message.

    **Pass condition:** an active staff account can sign in, deactivation takes
    effect on its open session at the next request, and the account cannot sign
    in again while inactive. Reactivation is not required by this item.

- [ ] 1.2.10 — Test email inbox for registration and verification flows.
      **Status: Blocked — live email testing will occur after deployment.**

### Required viewport matrix

Test the important pages at each viewport. Use a real phone for at least one portrait and one landscape pass; browser emulation alone is not sufficient for final sign-off.

| ID    | Label                   | Viewport/device | Status |
| ----- | ----------------------- | --------------- | ------ |
| 1.3.1 | Phone portrait          | 360×800         | [x]    |
| 1.3.2 | Phone large             | 390×844         | [ ]    |
| 1.3.3 | Phone landscape         | 667×375         | [ ]    |
| 1.3.4 | Tablet portrait         | 768×1024        | [ ]    |
| 1.3.5 | Tablet/desktop boundary | 1024×768        | [ ]    |
| 1.3.6 | Laptop                  | 1366×768        | [ ]    |
| 1.3.7 | Desktop                 | 1440×900        | [ ]    |
| 1.3.8 | Large desktop           | 1920×1080       | [ ]    |

### Browser matrix

- [ ] 1.4.1 — Chromium/Chrome desktop.
- [ ] 1.4.2 — Firefox desktop.
- [ ] 1.4.3 — Safari desktop or iOS Safari.
- [ ] 1.4.4 — Android Chrome on a real phone.
- [ ] 1.4.5 — iOS Safari on a real phone.
- [ ] 1.4.6 — NVDA with Firefox or Chrome on Windows.
- [ ] 1.4.7 — Keyboard-only pass without a mouse.
- [ ] 1.4.8 — Browser zoom at 80%, 100%, 125%, 150% and 200% on key pages.

## 2. Global checks

> Automated: every spec (runtime errors, titles, landmarks, overflow), `accessibility` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

Run these checks on every major page type, not only the home page.

- [ ] 2.1 — Page title is present and appropriate.
- [ ] 2.2 — No console errors occur during initial load or navigation.
- [ ] 2.3 — No failed critical network requests occur.
- [ ] 2.4 — No unexpected browser-native English error is shown to users.
- [ ] 2.5 — Flash success and error messages appear once and disappear appropriately.
- [ ] 2.6 — Loading indicators appear for slow requests.
- [ ] 2.7 — Empty states are understandable and have an appropriate next action.
- [ ] 2.8 — Validation errors appear next to the relevant control.
- [ ] 2.9 — Failed submissions preserve user-entered values where appropriate.
- [ ] 2.10 — Dialogs close with Close, Escape and outside click where expected.
- [ ] 2.11 — Dialog focus moves inside when opened and returns to the trigger when closed.
- [ ] 2.12 — Menus close on Escape, outside click and navigation.
- [ ] 2.13 — Back and forward navigation do not leave stale drawers, menus or dialogs open.
- [ ] 2.14 — Browser Back does not lose a dirty form without a warning.
- [ ] 2.15 — Skip link appears and moves focus to the page main content.
- [ ] 2.16 — There is one meaningful `<main>` per page.
- [ ] 2.17 — Heading levels are sequential and meaningful.
- [ ] 2.18 — All controls have visible or programmatic labels.
- [ ] 2.19 — Keyboard focus is always visible and has sufficient contrast.
- [ ] 2.20 — Touch targets are at least 44px where practical.
- [ ] 2.21 — There is no page-level horizontal scrolling.
- [ ] 2.22 — Long unbroken text does not zoom out or stretch the page.
- [ ] 2.23 — All important images have dimensions or a stable aspect-ratio box.
- [ ] 2.24 — Images below the fold load lazily where appropriate.
- [ ] 2.25 — Dark mode remains readable and does not lose borders, focus rings or errors.
- [ ] 2.26 — Server messages (flash toasts) appear in the language of the CMS or site. (Known gap: CMS flashes are Bangla only.)
- [ ] 2.27 — A throttled request (429) or an expired session (419) shows a translated message, never a raw error page.
- [ ] 2.28 — Clicking a link while offline shows a message instead of doing nothing.
- [ ] 2.29 — Native browser validation bubbles ("Please fill out this field") are accepted behaviour for required fields; confirm they are understandable in the tester's browser language.

## 3. Public site

### 3.1 Home page `/`

> Automated: `public-pages`, `frontend-coverage`, `accessibility` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

- [x] 3.1.1 — Anonymous user can load the page.
- [x] 3.1.2 — Header, logo, category navigation and search are visible.
- [ ] 3.1.3 — Lead story appears above the first fold as intended.
- [ ] 3.1.4 — Lead image loads with the correct crop and dimensions.
- [ ] 3.1.5 — Latest/category/article cards show correct title, category, date and image.
- [x] 3.1.6 — Breaking bar loads, moves correctly and does not create a horizontal scrollbar. **Passed on 2026-12-24: moving strip remained smooth and normal-speed while the homepage was scrolled.**
- [ ] 3.1.7 — Notice strip loads only when active and uses the correct styling.
- [ ] 3.1.8 — Breaking bar pauses on keyboard focus and pointer hover where designed.
- [ ] 3.1.9 — Breaking bar respects `prefers-reduced-motion`.
- [ ] 3.1.10 — Breaking bar can be dragged on touch without opening a headline accidentally.
- [ ] 3.1.11 — Tapping/clicking a breaking headline opens the correct article.
- [ ] 3.1.12 — Desktop header/navigation behaves correctly at `lg`.
- [ ] 3.1.13 — Phone header and bottom navigation behave correctly while scrolling down and up.
- [ ] 3.1.14 — Sticky ads do not cover content, forms or navigation.
- [ ] 3.1.15 — Ads reserve the correct space on desktop and phone.
- [ ] 3.1.16 — Home page remains usable when all media requests fail.
- [ ] 3.1.17 — Home page remains usable with a very long headline or paragraph word.
- [ ] 3.1.18 — Footer links work.
- [ ] 3.1.19 — Light and dark public themes are readable.

### 3.2 Article `/news/{id}/{slug?}`

> Automated: `public-pages`, `public-interactions`, `cms-content`, `seo` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

- [x] 3.2.1 — Published article opens by ID and slug.
- [x] 3.2.2 — Article headline, category, author, date and reading information are correct.
- [x] 3.2.3 — Article body renders paragraphs, headings, lists, links, quotes and images safely.
- [ ] 3.2.4 — Lead image is eager/high priority and has no layout jump.
- [ ] 3.2.5 — Body images have dimensions and load correctly.
- [ ] 3.2.6 — Tapping/clicking a body or lead image opens the lightbox.
- [ ] 3.2.7 — Lightbox supports next/previous, swipe, Escape, close button and focus return.
- [x] 3.2.8 — Related articles sidebar becomes sticky only at the intended width.
- [ ] 3.2.9 — Article share/copy controls work and show feedback.
- [ ] 3.2.10 — Bookmarks work for a verified reader.
- [ ] 3.2.11 — Guest comment form works when comments are enabled.
- [ ] 3.2.12 — Comment validation and character limit work.
- [ ] 3.2.13 — Comment submission shows the correct success/error flash.
- [ ] 3.2.14 — Moderation state is not exposed to the public.
- [ ] 3.2.15 — Archived, scheduled or missing articles do not appear publicly.
- [ ] 3.2.16 — Invalid article URL shows the correct error page.
- [ ] 3.2.17 — Article remains readable at 200% browser zoom.
- [ ] 3.2.18 — Text-size buttons grow and shrink the article text and stop at their limits.
- [ ] 3.2.19 — An old or slug-less article address lands on the canonical address.
- [ ] 3.2.20 — Comment honeypot and rate limit behave correctly; too many comments show a translated message.

### 3.3 Listings and categories

> Automated: `public-pages` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

Test `/category/{slug}`, `/latest`, `/tag/{slug}`, `/division/{slug}`, `/district/{slug}`, `/contributor/{slug}`.

- [ ] 3.3.1 — Each listing loads with the correct title and filter context.
- [ ] 3.3.2 — Cards have correct image, headline, metadata and links.
- [ ] 3.3.3 — Pagination works at first, middle and last page.
- [ ] 3.3.4 — Pagination preserves the current listing context.
- [ ] 3.3.5 — Empty listing state is clear.
- [ ] 3.3.6 — Invalid slugs show the correct not-found behavior.
- [ ] 3.3.7 — Category navigation and submenus work with mouse, touch and keyboard.
- [ ] 3.3.8 — No horizontal overflow appears at phone widths.
- [ ] 3.3.9 — Failed card images preserve card layout and do not stretch the page.

### 3.4 Search `/search`

> Automated: `frontend-coverage`, `resilience` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

- [x] 3.4.1 — Search form has a visible label or accessible name.
- [x] 3.4.2 — Search with Bangla text returns relevant results.
- [ ] 3.4.3 — Search with English text behaves correctly.
- [ ] 3.4.4 — Empty search is handled appropriately.
- [x] 3.4.5 — No-results state is clear.
- [x] 3.4.6 — Search suggestions appear after typing.
- [ ] 3.4.7 — Suggestions debounce correctly and do not spam requests.
- [x] 3.4.8 — Arrow keys move through suggestions.
- [ ] 3.4.9 — Enter opens the selected suggestion.
- [ ] 3.4.10 — Escape closes suggestions without unexpected navigation.
- [x] 3.4.11 — Clicking a suggestion opens the correct article.
- [ ] 3.4.12 — Search remains usable at phone widths and 200% zoom.
- [ ] 3.4.13 — Search works when the suggestion endpoint fails.

### 3.5 Breaking news `/breaking`

> Automated: `public-pages`, `cms-curation` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

- [ ] 3.5.1 — Breaking page loads current items in the intended order.
- [ ] 3.5.2 — Dates and Bangla numerals are correct.
- [ ] 3.5.3 — Empty state is clear.
- [ ] 3.5.4 — Pagination or loading behavior works if present.
- [ ] 3.5.5 — Headline links open the correct article.

### 3.6 Photos and galleries

> Automated: `public-pages`, `public-interactions`, `cms-galleries-videos-ads` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

Test `/photos` and `/gallery/{id}/{slug?}`.

- [ ] 3.6.1 — Gallery list loads with correct cover images, titles and counts.
- [ ] 3.6.2 — Gallery detail loads all items in the correct order.
- [ ] 3.6.3 — Gallery pagination or lazy loading works.
- [ ] 3.6.4 — Gallery images have stable dimensions.
- [ ] 3.6.5 — Gallery lightbox opens, closes, swipes and supports keyboard controls.
- [ ] 3.6.6 — Captions, credits and alt text are displayed appropriately.
- [ ] 3.6.7 — Missing or failed gallery images do not break the layout.
- [ ] 3.6.8 — Empty galleries have a clear state.

### 3.7 Video `/video`

> Automated: `public-pages`, `cms-galleries-videos-ads` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

- [ ] 3.7.1 — Video list loads with thumbnails, titles, category and date.
- [ ] 3.7.2 — External videos open the correct destination/player.
- [ ] 3.7.3 — Missing or invalid video thumbnails do not stretch the page.
- [ ] 3.7.4 — Empty video state is clear.
- [ ] 3.7.5 — Video layout works on phone, tablet and desktop.

### 3.8 Static pages

> Automated: `public-pages`, `public-interactions`, `cms-settings` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

Test `/about`, `/contact`, `/privacy-policy`, `/editorial-policy` and `/pages/{page}`.

- [ ] 3.8.1 — Static page title and rich text render safely.
- [ ] 3.8.2 — Static-page images have dimensions and correct alt behavior.
- [ ] 3.8.3 — Static-page images open in the lightbox where designed.
- [ ] 3.8.4 — Contact details and social links are correct.
- [ ] 3.8.5 — Contact form appears only when configured.
- [ ] 3.8.6 — Contact form validation, honeypot and rate limiting behave correctly.
- [ ] 3.8.7 — Contact success and error messages are understandable.
- [ ] 3.8.8 — Missing static page shows the correct not-found behavior.
- [ ] 3.8.9 — Rich text cannot inject unsafe HTML or scripts.

### 3.9 Public error and utility routes

> Automated: `public-pages`, `public-interactions`, `seo` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

- [ ] 3.9.1 — `/404` or an invalid URL shows the custom 404 page.
- [ ] 3.9.2 — 500 error page has useful recovery navigation.
- [ ] 3.9.3 — Error pages do not contain nested layouts or broken assets.
- [ ] 3.9.4 — `/robots.txt` is valid and contains the expected sitemap/disallows.
- [ ] 3.9.5 — `/sitemap.xml` loads and links to valid sitemap files.
- [ ] 3.9.6 — `/rss` loads valid XML.
- [ ] 3.9.7 — Newsletter confirmation and unsubscribe flows show understandable results.
- [ ] 3.9.8 — Public pages do not download CMS-only JavaScript in the browser network panel.
- [ ] 3.9.9 — The newsletter sign-up needs consent, accepts an optional name, and a repeat address is handled gracefully.
- [ ] 3.9.10 — The home page advertises the RSS feed (`<link rel="alternate" type="application/rss+xml">`).

## 4. Reader accounts

### 4.1 Reader authentication

> Automated: `reader-accounts`, `public-interactions` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

Test `/account/login`, `/account/register`, `/account/forgot-password`, `/account/reset-password` and `/account/verify-email`.

- [ ] 4.1.1 — Reader can register with valid data.
- [ ] 4.1.2 — Duplicate email/phone errors are clear.
- [ ] 4.1.3 — Invalid email, password and required-field errors are announced.
- [ ] 4.1.4 — Registration by emailed code works on the live/test mail system.
- [ ] 4.1.5 — Unverified reader is sent to verification when required.
- [ ] 4.1.6 — Verification succeeds with a valid code/link.
- [ ] 4.1.7 — Expired or invalid verification is handled clearly.
- [ ] 4.1.8 — Reader can request a password reset.
- [ ] 4.1.9 — Invalid or expired reset token is handled clearly.
- [ ] 4.1.10 — Reader can set a valid new password.
- [ ] 4.1.11 — Password rules and errors are understandable.
- [x] 4.1.12 — Reader login works with valid credentials.
- [ ] 4.1.13 — Wrong-password errors are announced on every repeated submission.
- [x] 4.1.14 — Logout clears the authenticated reader state.
- [ ] 4.1.15 — Auth pages work in light and dark mode.
- [ ] 4.1.16 — Resending the verification e-mail works and is throttled.
- [ ] 4.1.17 — A deactivated reader cannot sign in and gets the same message as a wrong password.
- [ ] 4.1.18 — Asking for a reset link never reveals whether an account exists.

### 4.2 Reader profile `/account`

> Automated: `reader-accounts` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

- [ ] 4.2.1 — Verified reader can open the profile.
- [ ] 4.2.2 — Reader can edit allowed profile fields.
- [ ] 4.2.3 — Validation errors are linked to fields.
- [ ] 4.2.4 — Dirty profile form warns before navigation.
- [ ] 4.2.5 — Successful save shows one success message.
- [ ] 4.2.6 — Failed save preserves entered data.
- [ ] 4.2.7 — Profile works at phone width without horizontal scroll.
- [ ] 4.2.8 — Unused avatar controls are absent from the UI.

### 4.3 Bookmarks `/account/bookmarks`

> Automated: `public-interactions` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

- [ ] 4.3.1 — Verified reader can bookmark an article.
- [ ] 4.3.2 — Bookmark button state updates immediately and after reload.
- [ ] 4.3.3 — Reader can remove a bookmark.
- [ ] 4.3.4 — Bookmarks list opens the correct articles.
- [ ] 4.3.5 — Empty bookmarks state is clear.
- [ ] 4.3.6 — Guest and unverified reader receive the correct restriction.
- [ ] 4.3.7 — Bookmark requests handle network failure without corrupting state.

## 5. Staff authentication

> Automated: `staff-auth`, `cms-settings` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

Test `/admin/login`, `/admin/forgot-password`, `/admin/reset-password` and `/admin/verify-email`.

- [ ] 5.1 — Login page renders the split image/card layout on desktop and laptop.
- [ ] 5.2 — Login page uses the stacked layout on smaller screens.
- [ ] 5.3 — Login background covers the entire image panel at normal and browser zoom levels.
- [ ] 5.4 — Uploaded login background appears in the real login page.
- [ ] 5.5 — Focal position and zoom saved in Site settings appear after login-page reload.
- [ ] 5.6 — Staff login works with valid credentials.
- [ ] 5.7 — Wrong-password error is visible and announced every time.
- [ ] 5.8 — Repeated login errors do not create duplicate or stale announcements.
- [ ] 5.9 — Inactive staff cannot log in.
- [ ] 5.10 — Password reset request and completion work.
- [ ] 5.11 — Invalid reset token is handled clearly.
- [ ] 5.12 — Email verification behavior is correct if enabled.
- [ ] 5.13 — Login page language toggle works.
- [ ] 5.14 — Login page works at 80%, 100%, 125%, 150% and 200% browser zoom.
- [ ] 5.15 — Login page has no horizontal scrolling at supported widths.
- [ ] 5.16 — Failed background image falls back to the bundled image.
- [ ] 5.17 — Failed background and fallback do not leave blank image space.
- [ ] 5.18 — Staff forgot-password never reveals whether an address has an account (currently fails, see automation doc).
- [ ] 5.19 — The staff sign-in page has a working skip link.
- [ ] 5.20 — The language toggle on the sign-in page works for a signed-out visitor (currently fails, see automation doc).

## 6. CMS shell and permissions

### 6.1 Shell/navigation

> Automated: `cms-permissions`, `cms-system` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

- [ ] 6.1.1 — Super admin can open the dashboard.
- [ ] 6.1.2 — Admin with grants sees only allowed modules in the sidebar.
- [ ] 6.1.3 — Admin without grants is limited to permitted account/dashboard areas.
- [ ] 6.1.4 — View-only admin sees pages but not create/edit/delete actions.
- [ ] 6.1.5 — Sidebar active state remains correct on index, create, edit and show pages.
- [ ] 6.1.6 — Mobile sidebar drawer opens and closes correctly.
- [ ] 6.1.7 — Sidebar closes after navigation on mobile.
- [ ] 6.1.8 — Skip link reaches main content.
- [ ] 6.1.9 — CMS header is sticky without covering page content.
- [ ] 6.1.10 — Theme toggle works in light and dark mode.
- [ ] 6.1.11 — Locale toggle works across every CMS page.
- [ ] 6.1.12 — English CMS uses sentence case and consistent terms.
- [ ] 6.1.13 — Bangla CMS values and messages are readable.
- [ ] 6.1.14 — Unauthorized route returns the designed 403 page.
- [ ] 6.1.15 — 403 page has no nested `<main>` and offers useful navigation.
- [ ] 6.1.16 — Admin pages remain usable at 390px and 1440px.
- [ ] 6.1.17 — Wide tables scroll inside their own container only.
- [ ] 6.1.18 — Every editing page warns before losing dirty input.
- [ ] 6.1.19 — A deactivated or deleted staff member's open session ends on its next request.
- [ ] 6.1.20 — An account with `create`/`edit` but no `view` grant sees no module and gets 403 (AA-07: verified safe).

### 6.2 Dashboard `/admin`

> Automated: `frontend-coverage`, `cms-permissions` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

- [ ] 6.2.1 — Dashboard loads without console errors.
- [ ] 6.2.2 — Summary cards show correct values or clear empty states.
- [ ] 6.2.3 — Dashboard links open the correct modules.
- [ ] 6.2.4 — Notification items open the correct destination.
- [ ] 6.2.5 — Dashboard works for super admin, broad admin and no-grant admin.
- [ ] 6.2.6 — Dashboard is readable on phone and tablet widths.

## 7. CMS content modules

### 7.1 Articles `/admin/articles`

> Automated: `cms-content` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

- [ ] 7.1.1 — Article list loads with sorting, filtering and pagination.
- [ ] 7.1.2 — Article table becomes usable cards on phone widths.
- [ ] 7.1.3 — Search/filter reset works.
- [ ] 7.1.4 — Empty and loading states are correct.
- [ ] 7.1.5 — Create form opens and all fields have labels.
- [ ] 7.1.6 — Article title, subtitle, summary, caption, credit and SEO limits work.
- [ ] 7.1.7 — Character counters show the correct remaining count.
- [ ] 7.1.8 — Counter announcement occurs near the limit without layout shift.
- [ ] 7.1.9 — Cover image picker opens, selects, replaces and removes images.
- [ ] 7.1.10 — Cover image failed-load retry works.
- [ ] 7.1.11 — Attached media controls wrap on narrow screens.
- [ ] 7.1.12 — TipTap editor supports required formatting and safe links.
- [ ] 7.1.13 — Slug generation/transliteration works and can be edited where allowed.
- [ ] 7.1.14 — Category, tag and contributor selectors work.
- [ ] 7.1.15 — Save validation errors appear beside controls and are announced.
- [ ] 7.1.16 — Dirty form navigation warning works.
- [ ] 7.1.17 — Direct posting works for authorized staff.
- [ ] 7.1.18 — Scheduling works with correct timezone display.
- [ ] 7.1.19 — Publishing and archiving work with correct confirmation behavior.
- [ ] 7.1.20 — Edit form loads all current data.
- [ ] 7.1.21 — Show page displays article content correctly.
- [ ] 7.1.22 — Delete/destructive actions require confirmation.
- [ ] 7.1.23 — Article list and form work in English and Bangla CMS locales.
- [ ] 7.1.24 — Saving straight after typing the title still works (the address is made before posting).
- [ ] 7.1.25 — A title already used by another article is explained beside the title.

### 7.2 Categories and tags

> Automated: `cms-content` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

Test `/admin/categories` and `/admin/tags`.

- [ ] 7.2.1 — Category list loads with correct system categories.
- [ ] 7.2.2 — Create category validates name, slug and description limits.
- [ ] 7.2.3 — Edit category saves changes.
- [ ] 7.2.4 — Tag list loads and supports its available actions.
- [ ] 7.2.5 — Duplicate names/slugs show useful errors.
- [ ] 7.2.6 — Destructive category actions show a confirmation dialog.
- [ ] 7.2.7 — System category behavior matches the accepted permission decision.
- [ ] 7.2.8 — Empty and loading states work.

### 7.3 Contributors `/admin/contributors`

> Automated: `cms-content` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

- [ ] 7.3.1 — Contributor list loads with sorting/pagination.
- [ ] 7.3.2 — Create contributor validates name, designation and bio limits.
- [ ] 7.3.3 — Edit contributor preserves existing data.
- [ ] 7.3.4 — Contributor image selection works if available.
- [ ] 7.3.5 — Delete/disable behavior uses confirmation.
- [ ] 7.3.6 — Contributor public link opens the correct listing.
- [ ] 7.3.7 — Phone layout has no sideways scroll.

### 7.4 Media `/admin/media`

> Automated: `cms-media` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

- [ ] 7.4.1 — Media list loads with filters and pagination.
- [ ] 7.4.2 — Image upload works with valid JPG, PNG and WebP.
- [ ] 7.4.3 — Invalid MIME type is rejected clearly.
- [ ] 7.4.4 — Image size limit is enforced and explained.
- [ ] 7.4.5 — Image is sanitized/processed and variants are available.
- [ ] 7.4.6 — Image edit dialog opens and saves alt text, caption and credit.
- [ ] 7.4.7 — Media character limits and counters work.
- [ ] 7.4.8 — Failed upload shows an actionable error.
- [ ] 7.4.9 — Failed image load shows a retry or fallback state.
- [ ] 7.4.10 — Delete requires confirmation.
- [ ] 7.4.11 — A media file used by a login background cannot be deleted until cleared.
- [ ] 7.4.12 — Video upload works with valid MP4/WebM.
- [ ] 7.4.13 — Invalid video and oversized video are rejected clearly.
- [ ] 7.4.14 — Video appears in the list after upload.
- [ ] 7.4.15 — Interrupted upload can resume after reloading the same tab and selecting the same file.
- [ ] 7.4.16 — Expired/failed resumable sessions are cleaned by the scheduler.
- [ ] 7.4.17 — Uploading identical picture content twice is handled sensibly (the server de-duplicates by content).
- [ ] 7.4.18 — A file that only pretends to be an image is rejected clearly.

### 7.5 Galleries `/admin/galleries`

> Automated: `cms-galleries-videos-ads` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

- [ ] 7.5.1 — Gallery list loads and paginates.
- [ ] 7.5.2 — Create gallery validates title and description limits.
- [ ] 7.5.3 — Gallery item picker can add, remove and reorder items.
- [ ] 7.5.4 — Item captions and credits save correctly.
- [ ] 7.5.5 — Edit gallery preserves item order.
- [ ] 7.5.6 — Gallery preview opens the correct public gallery.
- [ ] 7.5.7 — Delete requires confirmation.

### 7.6 External videos `/admin/external-videos`

> Automated: `cms-galleries-videos-ads` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

- [ ] 7.6.1 — External video URL validation works.
- [ ] 7.6.2 — Resolve/loading state is clear.
- [ ] 7.6.3 — Valid provider URL resolves title/thumbnail where supported.
- [ ] 7.6.4 — Invalid or unsupported provider shows an understandable error.
- [ ] 7.6.5 — Save/edit/delete actions respect permissions and confirmation.

## 8. CMS curation modules

### 8.1 Homepage `/admin/homepage`

> Automated: `cms-curation` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

- [ ] 8.1.1 — Homepage sections load in the correct order.
- [ ] 8.1.2 — Sections can be created/edited only with permission.
- [ ] 8.1.3 — Section name, slug and description limits/counters work.
- [ ] 8.1.4 — Drag/reorder works with mouse, keyboard and touch where supported.
- [ ] 8.1.5 — Changes save and appear on the public home page.
- [ ] 8.1.6 — Empty sections and missing articles are handled clearly.
- [ ] 8.1.7 — Dirty changes warn before navigation.

### 8.2 Breaking news `/admin/breaking-news`

> Automated: `cms-curation` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

- [ ] 8.2.1 — Breaking-news list loads active and inactive items.
- [ ] 8.2.2 — Create/edit validates headline limits.
- [ ] 8.2.3 — Publish/activate/deactivate behavior is correct.
- [ ] 8.2.4 — Public breaking page/bar updates after saving.
- [ ] 8.2.5 — Destructive actions require confirmation.

### 8.3 Notice strips `/admin/notice-strips`

> Automated: `cms-curation` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

- [ ] 8.3.1 — Notice list loads scheduled/current/expired strips.
- [ ] 8.3.2 — Create/edit validates content and schedule.
- [ ] 8.3.3 — Active notice appears publicly at the expected time.
- [ ] 8.3.4 — Expired notice disappears.
- [ ] 8.3.5 — Moving strip respects reduced motion and focus/hover behavior.
- [ ] 8.3.6 — No pause button is added; this is an owner decision for this application.

## 9. CMS engagement and revenue

### 9.1 Comments `/admin/comments`

> Automated: `cms-engagement` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

- [ ] 9.1.1 — Comment list filters by pending, approved, rejected, spam and hidden.
- [ ] 9.1.2 — Moderator can approve, reject, hide and mark spam according to permission.
- [ ] 9.1.3 — Destructive/status actions require the correct confirmation.
- [ ] 9.1.4 — Comment body and author data are displayed safely.
- [ ] 9.1.5 — Public article reflects moderation status after refresh.
- [ ] 9.1.6 — Empty and loading states work.
- [ ] 9.1.7 — The comment page opens on the Pending tab; searching keeps that tab, so approved comments need the All tab.
- [ ] 9.1.8 — A comment containing HTML or script is shown as plain text in the CMS and on the public page.

### 9.2 Newsletter `/admin/newsletter`

> Automated: `cms-engagement` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

- [ ] 9.2.1 — Subscriber list loads and paginates.
- [ ] 9.2.2 — Search/filter works if present.
- [ ] 9.2.3 — Export or unsubscribe actions work if present.
- [ ] 9.2.4 — Invalid or duplicate subscriber states are clear.
- [ ] 9.2.5 — Newsletter confirmation/unsubscribe public links work.

### 9.3 Analytics `/admin/analytics`

> Automated: `cms-engagement` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

- [ ] 9.3.1 — Analytics page loads with no console errors.
- [ ] 9.3.2 — Date/range filters work.
- [ ] 9.3.3 — Empty analytics state is clear.
- [ ] 9.3.4 — Views and dates are formatted correctly for Asia/Dhaka.
- [ ] 9.3.5 — Table is keyboard navigable.
- [ ] 9.3.6 — Screen reader can identify the table, headers, rows and values.
- [ ] 9.3.7 — Analytics remains usable on phone and tablet widths.
- [ ] 9.3.8 — Slow loading state does not shift the page excessively.

### 9.4 Advertising `/admin/advertising`

> Automated: `cms-galleries-videos-ads` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

- [ ] 9.4.1 — Advertisement list loads with status and placement.
- [ ] 9.4.2 — Authorized user sees create forms and the how-to note.
- [ ] 9.4.3 — View-only user does not see create forms/actions.
- [ ] 9.4.4 — Image and mobile image uploads work.
- [ ] 9.4.5 — Start/end scheduling works.
- [ ] 9.4.6 — Placement and page-type values are understandable in each CMS locale.
- [ ] 9.4.7 — Public ad appears in the intended slot and responsive format.
- [ ] 9.4.8 — Missing ad image does not create blank horizontal space or page zoom-out.
- [ ] 9.4.9 — Delete/deactivate actions use confirmation.

## 10. CMS system modules

### 10.1 Notifications `/admin/notifications`

> Automated: `cms-system` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

- [ ] 10.1.1 — Notification list loads.
- [ ] 10.1.2 — Unread/read state updates correctly.
- [ ] 10.1.3 — Notification links open the right page.
- [ ] 10.1.4 — Empty state works.
- [ ] 10.1.5 — Polling or refresh does not duplicate notifications or toasts.

### 10.2 Audit logs `/admin/audit-logs`

> Automated: `cms-system` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

- [ ] 10.2.1 — Audit list loads with filters and pagination.
- [ ] 10.2.2 — Audit detail opens the correct record.
- [ ] 10.2.3 — Old/new values are readable and safely formatted.
- [ ] 10.2.4 — No edit/delete controls appear.
- [ ] 10.2.5 — View-only permission behavior is correct.
- [ ] 10.2.6 — Long values do not create page-level overflow.

### 10.3 Admin users `/admin/admin-users`

> Automated: `cms-system`, `cms-permissions` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

Test as super admin and as non-super-admin.

- [ ] 10.3.1 — Only super admin can access the module.
- [ ] 10.3.2 — Admin list loads as cards on phones and a table on larger screens.
- [ ] 10.3.3 — Create account validates name, email, phone, designation and bio limits.
- [ ] 10.3.4 — Password fields show/hide correctly.
- [ ] 10.3.5 — Password rules hint appears and matches server rules.
- [ ] 10.3.6 — Unsaved changes warn before leaving a dirty account form.
- [ ] 10.3.7 — Account creation sends/sets the intended activation state.
- [ ] 10.3.8 — Permission grants can be assigned and removed.
- [ ] 10.3.9 — View-only account behavior is correct.
- [ ] 10.3.10 — Account deactivation prevents login.
- [ ] 10.3.11 — Reactivation restores login.
- [ ] 10.3.12 — Deletion requires confirmation and prevents later login.
- [ ] 10.3.13 — Password reset behavior works.
- [ ] 10.3.14 — An account with `create`/`edit` but no `view` is tested and documented.
- [ ] 10.3.15 — A no-grant admin can still access only allowed profile/password/dashboard areas.

### 10.4 Site settings `/admin/settings`

> Automated: `cms-settings`, `cms-media` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

#### 10.4.1 Site and branding

- [ ] 10.4.1.1 — Site name saves and appears on the public site. The CMS and staff sign-in page keep the product name by design.
- [ ] 10.4.1.2 — Tagline saves when non-empty.
- [ ] 10.4.1.3 — Empty tagline saves correctly.
- [ ] 10.4.1.4 — Logo can be selected from image media.
- [ ] 10.4.1.5 — Logo appears in the intended public and CMS locations.
- [ ] 10.4.1.6 — Remove logo works and the default mark returns.
- [ ] 10.4.1.7 — Favicon and Apple touch icon load.

#### 10.4.2 Login page background

- [ ] 10.4.2.1 — Login page settings are visible only to authorized staff.
- [ ] 10.4.2.2 — Image picker lists only valid image media.
- [ ] 10.4.2.3 — User-uploaded image appears in the cropper.
- [ ] 10.4.2.4 — Cropper frame has the intended desktop/laptop ratio.
- [ ] 10.4.2.5 — Dragging moves the focal subject.
- [ ] 10.4.2.6 — Arrow keys move the focal subject.
- [ ] 10.4.2.7 — Plus/minus buttons change zoom.
- [ ] 10.4.2.8 — Zoom slider changes zoom.
- [ ] 10.4.2.9 — No mouse-wheel action unexpectedly zooms the browser or image.
- [ ] 10.4.2.10 — Live desktop preview shows the uploaded image.
- [ ] 10.4.2.11 — Live laptop preview shows the uploaded image.
- [ ] 10.4.2.12 — Live phone preview shows the intended auth layout.
- [ ] 10.4.2.13 — Preview updates immediately after drag and zoom changes.
- [ ] 10.4.2.14 — Preview column stacks on the right on large CMS layouts.
- [ ] 10.4.2.15 — Preview moves below the cropper on narrow CMS layouts.
- [ ] 10.4.2.16 — Save persists image, focal point and zoom.
- [ ] 10.4.2.17 — Reloading settings restores the same crop state.
- [ ] 10.4.2.18 — Reloading `/admin/login` restores the same crop state.
- [ ] 10.4.2.19 — Removing the image returns to the bundled default.
- [ ] 10.4.2.20 — Failed uploaded image falls back without leaving a blank panel.
- [ ] 10.4.2.21 — Browser zoom at 80%–200% does not reveal blank space in `/admin/login`.
- [ ] 10.4.2.22 — Dirty crop changes warn before navigation.

#### 10.4.3 Upload settings and diagnostics

- [ ] 10.4.3.1 — Image and video size ceilings save within server hard limits.
- [ ] 10.4.3.2 — Invalid ceilings are rejected with useful errors.
- [ ] 10.4.3.3 — PHP upload limits and disk diagnostics display correctly.
- [ ] 10.4.3.4 — Upload self-test succeeds when configuration is valid.
- [ ] 10.4.3.5 — Upload self-test failure explains what to fix.

#### 10.4.4 Static pages

- [ ] 10.4.4.1 — About, Contact, Editorial Policy and Privacy Policy titles save.
- [ ] 10.4.4.2 — Rich-text bodies save and render safely.
- [ ] 10.4.4.3 — Static-page title limit and counter work.
- [ ] 10.4.4.4 — Dirty static-page form warns before leaving.
- [ ] 10.4.4.5 — Public static pages reflect saved content.
- [ ] 10.4.4.6 — A picture added to a static page opens in the lightbox.

#### 10.4.5 Contact, social, SEO, comments and display

- [ ] 10.4.5.1 — Contact address, phone and email save with validation.
- [ ] 10.4.5.2 — Social URLs save with validation.
- [ ] 10.4.5.3 — SEO description and robots rules save correctly.
- [ ] 10.4.5.4 — Sitemap line is preserved when robots rules are edited.
- [ ] 10.4.5.5 — Comments enabled/disabled state changes public behavior.
- [ ] 10.4.5.6 — Digit-type setting changes the digits shown on the public site (currently not wired, see the automation doc).
- [ ] 10.4.5.7 — Bengali-year (secondary calendar) setting changes the public masthead date.
- [ ] 10.4.5.8 — Each group saves independently without overwriting another.
- [ ] 10.4.5.9 — Unsaved changes in one settings group warn before leaving.

## 11. Accessibility pass

> Automated: `accessibility` (NVDA and other screen readers stay manual) (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

Run this section on representative public, reader, auth and CMS pages.

- [ ] 11.1 — Keyboard can reach every interactive control.
- [ ] 11.2 — Focus order follows the visual order.
- [ ] 11.3 — Focus is not trapped outside an open dialog/drawer.
- [ ] 11.4 — Escape closes dialogs, menus and drawers.
- [ ] 11.5 — Focus returns to the trigger after dialog/drawer close.
- [ ] 11.6 — Skip link is visible on focus and works.
- [ ] 11.7 — Links have descriptive accessible names.
- [ ] 11.8 — Icon-only buttons have accessible labels.
- [ ] 11.9 — Form fields have labels.
- [ ] 11.10 — Required fields and invalid fields are announced.
- [ ] 11.11 — `aria-invalid` and error descriptions update after failed submission.
- [ ] 11.12 — Repeated unchanged errors are announced again after each failed submit.
- [ ] 11.13 — Character counters are announced near the configured threshold.
- [ ] 11.14 — Tables have appropriate captions/headers or equivalent accessible labels.
- [ ] 11.15 — Sort controls announce their current sort direction.
- [ ] 11.16 — Pagination announces current/disabled pages.
- [ ] 11.17 — Images have useful alt text or intentionally empty alt text when decorative.
- [ ] 11.18 — Decorative motion stops with `prefers-reduced-motion`.
- [ ] 11.19 — Moving content pauses while focused/hovered as designed.
- [ ] 11.20 — Contrast passes in light and dark themes.
- [ ] 11.21 — No control relies on color alone to communicate state.
- [ ] 11.22 — NVDA can complete login, article creation, analytics navigation and settings save.
- [ ] 11.23 — Zoom to 200% does not hide controls or create inaccessible horizontal scrolling.
- [ ] 11.24 — Focus returns to the button that opened a dialog when it closes (media details, pickers, confirmations).
- [ ] 11.25 — Small targets (category submenu toggles, category links on cards) are at least 24×24 px.
- [ ] 11.26 — Buttons whose visible label is an icon keep an accessible name that describes the action.

## 12. Failure and recovery testing

> Automated: `resilience`, `cms-media`, `cms-settings` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

- [ ] 12.1 — Disable network before loading home; verify a useful error/recovery state.
- [ ] 12.2 — Disable network while searching; verify a useful error message.
- [ ] 12.3 — Disable network while opening the media picker; restore network and retry.
- [ ] 12.4 — Fail an article cover image; verify fallback/retry behavior.
- [ ] 12.5 — Fail a login background image; verify bundled fallback.
- [ ] 12.6 — Submit every major form with invalid data; verify field-level errors.
- [ ] 12.7 — Submit a dirty form, navigate away and cancel the warning; verify data remains.
- [ ] 12.8 — Submit a dirty form, navigate away and confirm; verify navigation completes.
- [ ] 12.9 — Reload during a resumable upload; verify resume behavior.
- [ ] 12.10 — Open a stale/expired link; verify an understandable 404 or expired state.
- [ ] 12.11 — Use browser Back and Forward through dialogs, forms, listings and auth pages.
- [ ] 12.12 — Open two tabs and save conflicting settings; verify the result is understandable.
- [ ] 12.13 — Expire the session while editing; verify the user is redirected without losing an unexplained error.
- [ ] 12.14 — Submit a form while offline; verify the message and that typed values stay.
- [ ] 12.15 — Send more requests than the throttle allows (login, comments); verify a translated message appears.

## 13. Performance and visual stability

> Automated: `public-pages` (stability and bundles); Slow 4G and Web Vitals stay manual (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

- [ ] 13.1 — Build production assets with `npm run build`.
- [ ] 13.2 — Build SSR assets with `npm run build:ssr`.
- [ ] 13.3 — Start and verify the Inertia SSR server if enabled.
- [ ] 13.4 — Confirm public pages do not download CMS bundles.
- [ ] 13.5 — Confirm heavy editor/drag-and-drop code loads only on pages that need it.
- [ ] 13.6 — Reload home on Slow 4G; verify text appears before large images.
- [ ] 13.7 — Reload an article on Slow 4G; verify no major content jump.
- [ ] 13.8 — Measure LCP, CLS and INP on deployed pages using Lighthouse/PageSpeed with mobile throttling.
- [ ] 13.9 — Confirm lead image priority and below-fold lazy loading.
- [ ] 13.10 — Confirm failed ads/media do not stretch the page or force phone zoom-out.
- [ ] 13.11 — Confirm repeated navigation does not duplicate toasts, polling or event listeners.
- [ ] 13.12 — Confirm no memory leak or runaway polling after navigating between CMS pages.

## 14. SEO and public metadata

> Automated: `seo` (see [FRONTEND_AUTOMATION.md](./FRONTEND_AUTOMATION.md)).

- [ ] 14.1 — Home has the expected title, description and canonical URL.
- [ ] 14.2 — Article pages have title, description, canonical, Open Graph and article metadata.
- [ ] 14.3 — Listing/category pages have appropriate metadata.
- [ ] 14.4 — Gallery/video pages have appropriate metadata.
- [ ] 14.5 — Static pages have appropriate metadata.
- [ ] 14.6 — 404/500 pages are not indexed unintentionally.
- [ ] 14.7 — Sitemap URLs are reachable and valid.
- [ ] 14.8 — RSS feed is valid XML with correct links and dates.
- [ ] 14.9 — Robots rules include required admin/account/search disallows.
- [ ] 14.10 — Public URLs use the real production `APP_URL`.
- [ ] 14.11 — Article structured data (NewsArticle) has headline, date, image and author.
- [ ] 14.12 — Private areas (`/admin`, `/account`, `/search`) are disallowed in robots.txt.

## 15. Final sign-off

- [ ] 15.1 — No critical or high frontend bugs remain.
- [ ] 15.2 — All owner/browser test items above are checked or have an accepted exception.
- [ ] 15.3 — All failed tests have an issue number, owner and retest requirement.
- [ ] 15.4 — `npm run check` result is recorded, including any docs-only formatting failure.
- [ ] 15.5 — `npm run types:check` passes.
- [ ] 15.6 — `npm run test` passes.
- [ ] 15.7 — `npm run i18n:check` passes.
- [ ] 15.8 — `composer lint` passes.
- [ ] 15.9 — `composer types:check` passes.
- [ ] 15.10 — `php artisan test` passes on the private MySQL test database.
- [ ] 15.11 — Production build and SSR build complete.
- [ ] 15.12 — Production CSP has been tested with all required frontend resources.
- [ ] 15.13 — Database backup is complete.
- [ ] 15.14 — First super admin exists and can log in.
- [ ] 15.15 — Scheduler and queue worker are running.
- [ ] 15.16 — `APP_URL` is the real production address.
- [ ] 15.17 — Core Web Vitals/INP have been recorded.
- [ ] 15.18 — Final reviewer has signed off.

## 16. Test record

| Date       | Tester                     | Browser/device                                               | Commit  | Result                                             | Issue links/notes                                                                                                                                                                                                                                     |
| ---------- | -------------------------- | ------------------------------------------------------------ | ------- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-23 | Owner                      | N/A — environment verification                               | 7c2cf00 | Phase 1 started; 1.1.1 passed                      | Private manual database confirmed: `jananews_test_saadman`; Playwright uses `jananews_e2e`.                                                                                                                                                           |
| 2026-12-23 | Owner                      | LAN browser; CMS Login page settings and `/admin/login`      | f517294 | 1.1.3 passed                                       | Private storage existed and was writable; image selection, save, reload persistence and login-page display all passed.                                                                                                                                |
| 2026-12-23 | Owner                      | LAN browser; `/admin/media` and public `/media/` URL         | 7607b7c | 1.1.4 passed                                       | Both storage links existed; a WebP upload opened in the CMS and at a public `/media/...` URL.                                                                                                                                                         |
| 2026-12-23 | Owner                      | LAN browser; restarted `npm run dev` and `php artisan serve` | 0c4ec7e | 1.1.9 passed; 1.1.10 blocked                       | The app loaded; clean-browser CSP/hot-reload confirmation remains.                                                                                                                                                                                    |
| 2026-12-24 | AI-assisted test run       | Chromium; colleague MySQL `jananews_e2e`                     | cc657cd | 1.1.13 passed; 1.1.14 historical; 1.1.15 passed    | Test URL: `http://192.168.0.113:8000`; manual DB: `jananews_test_saadman`; 217 passed, 7 skipped, 0 failed, 2 flaky. Both flaky cases passed on retry and isolated reruns. This copy now uses `jananews_e2e`; the colleague uses `jananews_e2e_crud`. |
| 2026-12-24 | Owner                      | Chromium; public `/` and `http://192.168.0.113:8000`         | f367355 | 1.1.10 and 3.1.6 passed; 1.1.11 and 1.1.12 blocked | F-019 and F-020 resolved. No duplicate-root or hydration warning remained, and the breaking/headline strip stayed smooth while scrolling. No continuous queue worker or scheduler process was running.                                                |
| 2026-12-24 | Owner                      | Terminal queue worker                                        | 9ec363b | 1.1.11 passed                                      | `php artisan queue:work --tries=3` remained running and processed jobs successfully.                                                                                                                                                                  |
| 2026-12-24 | Owner                      | Terminal scheduler                                           | 9ec363b | 1.1.12 passed                                      | `php artisan schedule:work` ran `articles:publish-due` successfully at 09:23 and 09:24.                                                                                                                                                               |
| 2026-12-24 | Owner                      | Chromium; manual reader database                             | 9ec363b | 1.2.3 passed                                       | Unverified `lamiarahmanatushi@gmail.com` was blocked from `/account` and `/account/bookmarks`, with redirects to `/account/verify-email`.                                                                                                             |
| 2026-12-24 | Owner                      | Chromium; manual staff database                              | 2b269b2 | 1.2.4 passed                                       | Active manual `super_admin@jananews.test` opened `/admin` and `/admin/admin-users`.                                                                                                                                                                   |
| 2026-12-24 | Owner                      | Chromium; manual staff database                              | 849bb4d | 1.2.5 passed                                       | Broad manual admin `broad_admin_manual@jananews.test` opened dashboard, articles, media and categories; `/admin/admin-users` was denied.                                                                                                              |
| 2026-12-24 | AI-assisted browser retest | Chromium 320px                                               | c1b8d78 | Admin-users/mobile dropdown responsiveness passed  | Super-admin block, account/notification menus and row-action dropdowns stayed within the 320px viewport; no horizontal overflow.                                                                                                                      |
| 2026-12-24 | Owner                      | Chromium; manual staff database                              | 3b9e32b | 1.2.6 passed                                       | View-only manual admin `view_admin_manual@jananews.test` opened list pages; mutations and `/admin/admin-users` were denied.                                                                                                                           |
| 2026-12-26 | Owner                      | Chromium; manual staff database                              | 3e6782c | 1.2.7 passed                                       | No-grants admin loaded `/admin` and `/admin/personal-settings`; articles, media, categories, admin-users and settings returned 403. Checklist `/admin/profile` reference corrected to `/admin/personal-settings`.                                     |
| 2026-12-26 | Owner                      | Google Chrome; Linux desktop; manual staff database          | 3e6782c | 1.2.8 passed                                       | Create-article grant automatically included article view. Article dashboard/list/create pages loaded; media, admin-users and settings returned 403.                                                                                                   |
| 2026-12-26 | Owner                      | Google Chrome; Linux desktop; manual staff database          | 3e6782c | 1.2.9 passed                                       | Deactivated staff session redirected to `/admin/login`; later login used the same wrong-password message, preventing account enumeration.                                                                                                             |
| 2026-12-26 | Owner                      | Live email environment unavailable                           | 3e6782c | 1.2.10 blocked                                     | Manual `.env` uses `MAIL_MAILER=log`; live inbox testing is deferred until deployment.                                                                                                                                                                |
| 2026-12-26 | Owner                      | Chrome emulation; 360×800; Linux desktop                     | c018621 | 1.3.1 passed                                       | Public, reader and admin pages contained correctly. Mobile admin login intentionally remained form-only with no image panel.                                                                                                                          |
| 2026-12-26 | Owner                      | Session stop; no live email or real-device testing           | c018621 | Paused at 39/515                                   | Next item is 1.3.2. Future sessions must offer manual testing, development, separate task or status review first and must not run automation unsolicited.                                                                                             |
