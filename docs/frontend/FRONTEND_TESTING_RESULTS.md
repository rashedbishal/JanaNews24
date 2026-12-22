# Frontend Testing Results

Use this document as the running record for the manual frontend test pass. Add
one entry for each confirmed issue, then link the issue to the checklist item
in [FRONTEND_TESTING.md](./FRONTEND_TESTING.md).

## Test session

| Field | Value |
| --- | --- |
| Environment | Shared development project switched to `jananews_test` |
| Application URL | `http://192.168.0.113:8000` |
| Database | `jananews_test` on `192.168.0.108:3306` |
| Tester |  |
| Date |  |
| Browser/device |  |

## Findings

### F-001 — React hydration mismatch on the public homepage

| Field | Details |
| --- | --- |
| Status | Fixed in working tree; needs browser retest |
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

## Retest log

| Finding | Date | Browser/device | Result | Notes |
| --- | --- | --- | --- | --- |
| F-001 | 2026-12-22 | Incognito browser at `192.168.0.113:8000` | Passed | Hydration warning gone. Header suggestions appeared, Arrow Up/Down worked, selecting a suggestion navigated correctly, and no new console errors appeared. |
| F-002 |  |  |  |  |

## Manual testing progress

- [ ] Environment and database verified.
- [ ] Smoke test completed.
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
