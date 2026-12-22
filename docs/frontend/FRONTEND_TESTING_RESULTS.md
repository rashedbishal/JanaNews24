# Frontend Testing Results

Use this document as the running record for the manual frontend test pass. Add
one entry for each confirmed issue, then link the issue to the checklist item
in [FRONTEND_TESTING.md](./FRONTEND_TESTING.md).

## Test session

| Field | Value |
| --- | --- |
| Environment | Shared development project switched to `jananews_test_saadman` |
| Application URL | `http://192.168.0.113:8000` |
| Database | `jananews_test_saadman` on `192.168.0.108:3306` |
| Tester |  |
| Date |  |
| Browser/device |  |

## Findings

### F-001 — React hydration mismatch on the public homepage

| Field | Details |
| --- | --- |
| Status | Passed in browser retest |
| Severity | Medium |
| Area | Public homepage / SSR hydration |
| Evidence | Browser console reported a React hydration mismatch. `HeaderSearch` received different generated IDs: server `_R_1hi_-list`, client `_R_669_-list`. |
| Impact | The page rendered, but the server and client DOM did not match. This can cause interactive attributes to behave unpredictably and should not remain in the console. |
| Cause | `HeaderSearch` used React `useId()` for two known desktop/mobile instances. The Vite development client and SSR render path produced different internal `useId()` paths, so the server emitted `_R_1hi_-list` while the client expected `_R_669_-list`. |
| Fix | Replaced the generated IDs with explicit stable IDs: `desktop-header-search-list` and `mobile-header-search-list`. The live HTML now contains the stable desktop ID. |
| Retest | Hard-refresh the homepage with DevTools Console open. Confirm the hydration warning is gone, then focus the header search and verify suggestions, keyboard navigation and submission. |

### F-002 — Test database initially lacked usable seeded application data

| Field | Details |
| --- | --- |
| Status | Resolved |
| Severity | Test blocker |
| Area | Test environment / seed data |
| Evidence | The application opened, but the tester reported that there was no visible data. Initial row counts were zero for users, articles, categories, media, site settings and readers. |
| Impact | Public pages, search, media previews and CMS workflows cannot be tested meaningfully without representative data and accounts. |
| Resolution | The base seeders and `FakeDataSeeder` were run against `jananews_test`. The database now contains synthetic articles, media, readers, galleries, advertisements, categories and site settings. |

### F-003 — Related-articles sidebar had an internal scrollbar and was covered by the public header

| Field | Details |
| --- | --- |
| Status | Passed in browser retest |
| Severity | Medium |
| Area | Public article page / related-articles sidebar |
| Evidence | The sidebar used `max-h-[calc(100svh-5rem)] overflow-y-auto`, which created a nested scrollbar. Its `top-16` offset did not account for the sticky masthead, breaking strip and notice strip. |
| Fix | Removed the internal height/overflow limit and made the sticky top offset follow the measured visible public header height through `--public-related-top`. |
| Retest | Open an article with related articles, scroll the page, and confirm the sidebar has no internal scrollbar and is never hidden behind the public header strips. |

### F-004 — Search test was blocked by a non-matching term and a disconnected Vite session

| Field | Details |
| --- | --- |
| Status | Passed in browser retest |
| Severity | Low for the application; test environment warning |
| Area | Public search / local development tooling |
| Evidence | The query `সংবাদ` returned no results in the seeded database. Direct inspection found no published title containing that term, while `স্মার্টফোন` matched 4 published titles and `মানুষ` matched 36. The browser also reported that the Vite connection was lost and that its blob worker was blocked by the local CSP. |
| Next action | Restart `composer run dev`, reload the page, and retest search using `স্মার্টফোন`. Treat the browser logger and React DevTools lines as informational. |

### F-005 — Bangla search highlighting separated a combining vowel mark

| Field | Details |
| --- | --- |
| Status | Passed in browser retest |
| Severity | Medium |
| Area | Public search result snippets |
| Evidence | Highlighting a Bangla term could split the following combining vowel sequence, making words containing `ের` appear visually incorrect. |
| Fix | Search highlighting now keeps trailing Unicode combining marks with the highlighted term and prefers longer terms first. |
| Retest | Search for `মানুষ` or `স্মার্টফোন` and confirm highlighted words remain correctly shaped, especially words containing `ের`. |

### F-006 — Public pagination displayed every page number

| Field | Details |
| --- | --- |
| Status | Passed in browser retest |
| Severity | Low |
| Area | Public search and listing pagination |
| Evidence | Pagination rendered all page numbers instead of keeping the first and last pages visible with ellipses. |
| Fix | Public pagination now renders a compact range with the first page, last page, nearby pages and ellipses, while preserving Previous and Next controls. |
| Retest | On a multi-page result set, confirm compact ranges such as `1 2 3 … 7`, and confirm the range updates when moving to a middle or final page. |

## Retest log

| Finding | Date | Browser/device | Result | Notes |
| --- | --- | --- | --- | --- |
| F-001 | 2026-12-22 | Incognito browser at `192.168.0.113:8000` | Passed | Hydration warning gone. Header suggestions appeared, Arrow Up/Down worked, selecting a suggestion navigated correctly, and no new console errors appeared. |
| F-002 |  |  |  |  |
| F-003 | 2026-12-22 | Incognito browser at `192.168.0.113:8000` | Passed | Related-articles sidebar had no internal scrollbar, stayed below the public header strips, and the article scrolled normally. |
| F-004 | 2026-12-22 | Incognito browser at `192.168.0.113:8000` | Passed | Search was retested with `স্মার্টফোন`; results, navigation, empty state and console behavior passed after restarting Vite. |
| F-005 | 2026-12-22 | Incognito browser at `192.168.0.113:8000` | Passed | Bangla highlighting remained correctly shaped around combining marks such as `ের`. |
| F-006 | 2026-12-22 | Incognito browser at `192.168.0.113:8000` | Passed | Pagination showed compact ranges with first/last pages and updated correctly on middle and final pages. |

## Completed steps

| Step | Result | Notes |
| --- | --- | --- |
| 1 — Hydration and header search | Passed | Hydration warning resolved; suggestions, keyboard navigation and selection worked without new console errors. |
| 2 — Homepage smoke test | Passed | Logo, content, images, breaking/news strips, navigation and article opening all worked. No overflow, broken images or console errors were found. |
| 3 — Public navigation and content pages | Passed | Navigation and article content worked. Related-articles sidebar was retested after the layout fix and remained visible without an internal scrollbar or header overlap. |
| 4 — Public search and results | Passed | Search results, result navigation, browser Back, empty state, compact pagination, Bangla highlighting and clean console passed. Noto Sans Bengali was also verified visually. |
| 5 — Reader authentication | Passed | Empty submission used browser-native required-field validation; wrong-password messaging, valid login, account redirect, session persistence, logout and access protection all passed without new console errors. |

## Manual testing progress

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

- [x] Unit/component suite passes: 99 passed, 17 intentionally skipped.
- [x] Playwright inventory contains 19 browser tests covering public routes,
  navigation, search, reader authentication/profile forms, staff login,
  authenticated CMS routes, responsive overflow and login-background preview
  controls.
- [ ] Playwright browser execution is pending creation/availability of the
  disposable `jananews_e2e` MySQL database. It must not use the manual test
  database because the browser server runs `migrate:fresh` and reseeds its
  configured database.
- [ ] Isolated fixture suites remain for destructive CMS CRUD, permissions,
  uploads, queues/schedulers, external services and email flows.
