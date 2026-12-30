# Frontend automation coverage

This document maps the manual checklist ([FRONTEND_TESTING.md](./FRONTEND_TESTING.md))
to the automated tests that already prove it, so a manual pass only has to cover
what a machine cannot judge. Run the automation first; anything it passes does not
need to be repeated by hand, except for the "Still manual" list below.

Findings made while building the suite are in
[FRONTEND_TESTING_RESULTS.md](./FRONTEND_TESTING_RESULTS.md).

## Recorded automated result

Historical full run (2026-12-23): **219 passed, 7 skipped (tracked gaps below),
0 failed, 0 flaky, 12.8 minutes.** The unit suite has 104 passing tests.

A supplementary 2026-12-24 run against `jananews_e2e` recorded **217 passed, 7
skipped, 0 failed, 2 flaky, 13.9 minutes**; both flaky cases passed on retry and
in isolated reruns. It predates the current database guard and is retained only
as historical evidence, not as the current runner baseline.

## Suites

| Suite                | Command                          | What it covers                                                                                                                  |
| -------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Unit/component       | `npm run test`                   | Formatting, validation, reusable components, layouts, permissions and utility behaviour.                                        |
| Browser (Playwright) | `npm run test:e2e`               | The whole public site, reader and staff accounts, every CMS module, accessibility, network failure and SEO, in a real Chromium. |
| Gated audits         | `RUN_AUDIT_TESTS=1 npm run test` | Source-level identity, content, media, engagement and presentation audits.                                                      |

## Running the browser suite

Playwright uses `E2E_DB_DATABASE` from the process environment or local `.env`.
It defaults to `jananews_e2e` for this environment and refuses database names
that do not match a dedicated `_e2e` or `_e2e_<suffix>` name. The colleague uses `jananews_e2e_crud` in their own
local `.env`; it must not point here. Do not point it at the manual test database
because the Playwright web server intentionally runs `migrate:fresh` and reseeds it.

```bash
npm run test:e2e                      # builds, resets the e2e database, seeds, serves, tests
SKIP_E2E_BUILD=1 npm run test:e2e     # same, without rebuilding the assets
npx playwright test cms-content       # one file
```

### Databases (owner decision, 2026-12-23)

Nothing runs on the developer's own PC. All databases live on the colleague's PC
(`192.168.0.107` at the time of writing; the host, user and password are read from
`.env`, so a changed DHCP address only needs `.env` updated).

| Database                | Used for                                                 | Reset by tests?                                              |
| ----------------------- | -------------------------------------------------------- | ------------------------------------------------------------ |
| `jananews_test_saadman` | Manual testing and daily development                     | Never                                                        |
| `jananews_e2e_crud`     | Colleague's disposable Playwright browser suite          | **Yes, on every normal run** (`migrate:fresh` + `E2eSeeder`) |
| `jananews_e2e`          | Frontend developer's disposable Playwright browser suite | **Yes, on every normal run** (`migrate:fresh` + `E2eSeeder`) |
| `jananews_test`         | The colleague's own work                                 | Never                                                        |

`tests/e2e/support/server-env.ts` refuses to start unless the selected database
name matches `_e2e` or `_e2e_<suffix>`, so the suite cannot wipe manual or
developer databases.

### Things that matter when running it

- **Stop other runs first.** Two runs against the same `_e2e` database at once
  reset each other's data. The owner's `jananews_e2e` and colleague's
  `jananews_e2e_crud` databases must remain separate.
- **`composer dev` may stay running.** `E2E_IGNORE_VITE_HOT` (set only by the
  Playwright server, read in `AppServiceProvider`) makes the e2e server use the
  production build even while `public/hot` exists.
- **Logins are throttled** (5 per minute per IP). `auth.setup.ts` signs in each
  role once and saves the sessions in `tests/e2e/.auth/` (git-ignored); tests
  reuse them. A test that deliberately hammers a throttled endpoint calls
  `clearThrottles()` first.
- **Iterating:** `E2E_REUSE_SERVER=1` only serves (it never builds, resets or
  seeds) and reuses a server that is already running. Add `--no-deps` to skip the
  sign-in step. Re-run the sign-in step after any reseed.
- The first run needs Playwright's own browser: `npx playwright install chromium`.
- Do not load `.env` into the Node process: Node does not expand `${APP_NAME}` and a
  literal copy leaks into the Vite build (the page title then shows `${APP_NAME}`).
  `server-env.ts` reads only the four connection keys.
- Test-made records use unique names (`uid()`), so runs in reuse mode do not
  collide. Tests that change a shared setting restore it in a `finally`.

### Fixtures (`database/seeders/E2eSeeder.php`)

All accounts use the password `password`.

| Account                                       | Purpose                                         |
| --------------------------------------------- | ----------------------------------------------- |
| `super_admin@jananews.test` (English CMS)     | Everything, including admin accounts            |
| `super_admin_bn@jananews.test` (Bangla CMS)   | Bangla CMS checks                               |
| `admin_broad@jananews.test`                   | Every module permission, but not admin accounts |
| `admin_view@jananews.test`                    | Only the `*.view` grants                        |
| `admin_none@jananews.test`                    | No grants                                       |
| `admin_edit_noview@jananews.test`             | `create`/`edit` stored without `view` (AA-07)   |
| `admin_inactive@jananews.test`                | Deactivated staff                               |
| `reader1@example.com` … `reader6@example.com` | Verified readers with bookmarks                 |
| `reader_fresh@example.com`                    | Verified reader with no bookmarks               |
| `reader_unverified@example.com`               | Unverified reader                               |
| `reader_inactive@example.com`                 | Deactivated reader                              |

Content comes from `FakeDataSeeder` (about 150 articles, galleries, videos,
comments, subscribers, ads, analytics).

## Coverage map

`tests/e2e/…` unless stated. "Section" numbers are those in FRONTEND_TESTING.md.

| Section                         | Automated in                                                                      | What is asserted                                                                                                                                                                                                                                                                                                                                                |
| ------------------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Test preparation             | `auth.setup.ts`, `support/server-env.ts`                                          | Accounts exist and sign in; the database name guard; viewport matrix is used by the layout tests                                                                                                                                                                                                                                                                |
| 2. Global checks                | every spec through `watchRuntime`                                                 | No uncaught errors, console errors, failed requests or HTTP ≥ 400 unless a test expects one (2.2, 2.3); title present and without `${` (2.1); one `<main>`, one `<h1>`, sequential headings, named controls (2.16–2.18); no horizontal overflow (2.21, 2.22); picture dimensions or reserved space, lazy loading (2.23, 2.24); flash messages appear once (2.5) |
| 3.1 Home                        | `public-pages`, `frontend-coverage`, `public-interactions`, `accessibility`       | Header, nav, search, lead story above the fold, breaking bar without overflow, reduced motion, footer links, dark theme, long-word and failed-picture resilience                                                                                                                                                                                                |
| 3.2 Article                     | `public-pages`, `public-interactions`, `cms-content`, `cms-engagement`, `seo`     | Open by id/slug and canonical redirect, lightbox (keyboard, swipe, Escape, focus return), text size, copy link, comments (guest, limits, honeypot, throttle, moderation hidden), bookmarks, scheduled/archived/missing are not public, article metadata                                                                                                         |
| 3.3 Listings                    | `public-pages`, `frontend-coverage`                                               | Category/contributor pages, pagination keeps context, invalid slugs 404                                                                                                                                                                                                                                                                                         |
| 3.4 Search                      | `frontend-coverage`, `resilience`                                                 | Suggestions, arrow keys, results, empty state, pagination, works when suggestions fail                                                                                                                                                                                                                                                                          |
| 3.5–3.7 Breaking, photos, video | `public-pages`, `public-interactions`, `cms-curation`, `cms-galleries-videos-ads` | Pages load, lightbox on galleries, empty/overflow behaviour, publish/archive effects                                                                                                                                                                                                                                                                            |
| 3.8 Static pages                | `public-pages`, `cms-settings`                                                    | Titles save and show; contact form validation, success, honeypot, throttle                                                                                                                                                                                                                                                                                      |
| 3.9 Errors and utilities        | `public-pages`, `seo`, `public-interactions`                                      | Branded 404, robots, sitemaps, RSS (well-formed, real links), newsletter confirm/unsubscribe, no CMS code on public pages                                                                                                                                                                                                                                       |
| 4.1 Reader authentication       | `reader-accounts`, `frontend-coverage`, `public-interactions`                     | Register, duplicate/weak/mismatch errors, verification by signed link, tampered link, unverified restrictions, reset (valid, used, invalid), throttling, every wrong password announced                                                                                                                                                                         |
| 4.2 Reader profile              | `reader-accounts`                                                                 | Fields, no avatar, save once, failed save keeps data, password change, phone width                                                                                                                                                                                                                                                                              |
| 4.3 Bookmarks                   | `public-interactions`                                                             | Add, reload, list, remove, guest and unverified restrictions                                                                                                                                                                                                                                                                                                    |
| 5. Staff authentication         | `staff-auth`, `cms-settings`, `admin`                                             | Split/stacked layout, background fills the panel at 80–200 % zoom, fallback image, sign-in/out, wrong-password announcement, throttling, unverified staff, reset flow, enumeration check (fixme)                                                                                                                                                                |
| 6.1 Shell and permissions       | `cms-permissions`, `cms-system`                                                   | Guest redirect, super admin, broad, view-only, no-grant, AA-07, 403 page, sidebar per role, dark/light and language toggles                                                                                                                                                                                                                                     |
| 6.2 Dashboard                   | `frontend-coverage`, `cms-permissions`                                            | Loads for each role                                                                                                                                                                                                                                                                                                                                             |
| 7.1 Articles                    | `cms-content`                                                                     | List, filters, sorting, pagination, phone cards, limits and counters, validation, slug race, duplicate title, create/edit/schedule/archive, dirty-form guard, editor formatting                                                                                                                                                                                 |
| 7.2–7.3 Taxonomy, contributors  | `cms-content`                                                                     | Create, duplicate errors, edit, confirmed delete, public link                                                                                                                                                                                                                                                                                                   |
| 7.4 Media                       | `cms-media`                                                                       | PNG/JPEG/WebP/WebM upload, wrong type, over size, empty, fake image, details dialog and limits, confirmed delete, in-use protection, failed pictures, interrupted and resumed upload, self-test                                                                                                                                                                 |
| 7.5–7.6 Galleries, videos       | `cms-galleries-videos-ads`                                                        | Create, limits, add/caption/remove/reorder items, publish/archive, confirmed delete; external-video validation, edit limits, confirmed remove                                                                                                                                                                                                                   |
| 8. Curation                     | `cms-curation`                                                                    | Homepage sections and items (limits, duplicate slug, public effect, confirmed remove), breaking news (limits, public effect, expiry, confirmed delete), notice strips                                                                                                                                                                                           |
| 9. Engagement and revenue       | `cms-engagement`, `cms-galleries-videos-ads`                                      | Comment filters/moderation/safe display, newsletter list/filters/export, analytics table and phone layout, ads (HTTPS rule, placement, public slot, campaigns, networks)                                                                                                                                                                                        |
| 10. System                      | `cms-system`, `cms-settings`, `cms-permissions`                                   | Notifications, audit log (filter, detail, read-only, long values), admin accounts (limits, grants, deactivate, reactivate, password, delete), profile, password, every settings tab, login-background cropper end to end                                                                                                                                        |
| 11. Accessibility               | `accessibility`                                                                   | axe (WCAG 2.2 AA) on every page type in light and dark, open dialogs, skip links, focus trap and return, Escape, menus, reduced motion, 24 px targets, 200 % zoom                                                                                                                                                                                               |
| 12. Failure and recovery        | `resilience`, `cms-media`, `cms-settings`                                         | Offline link/search/picker/form, session expiry, two tabs saving, stale links, Back/Forward, resumed upload                                                                                                                                                                                                                                                     |
| 13. Performance and stability   | `public-pages`                                                                    | No CMS/editor code on public pages, lead picture priority, lazy images, failed media never stretch the page                                                                                                                                                                                                                                                     |
| 14. SEO                         | `seo`                                                                             | Title/description/canonical/Open Graph/JSON-LD per page type, 404 not canonical, private areas disallowed, sitemaps, RSS, icons                                                                                                                                                                                                                                 |

## Tracked gaps (`test.fixme`)

These tests describe the correct behaviour and are skipped until the underlying
problem is fixed. They show as "skipped" in the report; remove the `fixme` line to
turn them back on.

| Test                                                                                             | Why                                                                                                               | Owner              |
| ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- | ------------------ |
| `public-pages` › article body pictures carry width and height                                    | The body image node has no size, so the public controller must send it                                            | Backend            |
| `staff-auth` › language buttons switch the page                                                  | `PATCH /admin/locale` is inside the authenticated group, so a signed-out visitor cannot use the login-page toggle | Backend            |
| `staff-auth` › asking for a reset never reveals whether the address exists                       | Fortify answers differently, in English, for unknown addresses                                                    | Backend            |
| `cms-engagement` › export downloads a CSV                                                        | `csvValue()` returns null for a subscriber with no name, so the export answers 500                                | Backend            |
| `cms-settings` › the digit-type setting changes the digits                                       | "Digit type" is saved but nothing on the public site reads it                                                     | Backend + frontend |
| `cms-curation` › layout names / `cms-galleries-videos-ads` › placement names in the CMS language | Bangla names in the English CMS (existing owner decision)                                                         | Owner              |

## Still manual (and why)

- Real phones and tablets, iOS Safari, Firefox and Safari rendering, touch
  gestures on real hardware (the suite emulates touch only).
- Screen readers (NVDA and others), and whether announcements sound right.
- Browser zoom as a person sees it. The suite checks the same layouts at the
  equivalent window sizes, not the browser's own zoom control.
- Subjective visual quality: spacing, alignment, colour taste, how a Bangla
  headline looks.
- Real e-mail delivery and the "registration by emailed code" flow on the live site.
- Core Web Vitals and INP on the deployed site with mobile throttling.
- The production Content-Security-Policy with the real fonts, pictures and embeds.
- Static-page pictures and the division/district listings: the seed data has
  neither pictures in static pages nor geography.
- Anything that depends on the scheduler or a queue worker running continuously
  (publishing at the scheduled minute, upload clean-up).

## For whoever continues (handoff)

**Next steps, in order**

1. Run `npm run test:e2e` and confirm it is still green (219 pass, 7 skipped).
2. Look at these screens in a browser; they were changed on 2026-12-23 and checked
   by tests only, never by eye: public category submenu toggles, article text-size
   buttons (now icons), staff profile (new counters), staff sign-in (new skip link),
   gallery list placeholder, and the new network/429/419 toasts.
3. Get the backend fixes (BE-06 to BE-10), then delete the matching `test.fixme`
   lines. Each skipped test is the acceptance test for its fix.
4. Walk the manual checklist for what remains manual (see "Still manual").
5. Open owner decisions are listed in FRONTEND.md, "Where we left off (2026-12-23)".

**Traps when writing or changing tests**

- `browser.newContext()` inside a test inherits the file's `test.use({ storageState })`.
  For a guest or a fresh sign-in pass `storageState: { cookies: [], origins: [] }`.
- In a dialog, `getByRole('button').last()` is the corner close (X). Click the
  confirm button by name, excluding Cancel and Close.
- Hidden switch or checkbox inputs cannot be clicked; click their `<label>`.
- Tags and breaking-news entries keep their text in input values, so find the row by
  evaluating input values, not by text.
- The public home page never repeats an article already shown higher up; use an
  old, unused article when testing homepage sections.
- The comment moderation page opens on Pending; use `?status=all` when searching.
- After a failed login the app clears the password field a moment later. Wait for it
  before typing again, or the browser blocks the next submit.
- Wait for the response of an action (publish, archive, reorder) before checking its
  public effect; a toast from an earlier action can still be on screen.
- Do not run two Playwright runs at once against the same `_e2e` database, and
  re-run the sign-in step after any reseed.
