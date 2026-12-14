# JanaNews24 Frontend Reference

The central reference for frontend work on this project. Read it before changing any UI, then re-check the code it cites: an audit goes stale.

> **Not tracked by Git:** `.gitignore` line 47 ignores `/docs`, so this file exists only on this machine until that rule is changed or the file is force-added.

- **Audit date:** 2026-12-14, commit `2022224` (branch `main`)
- **Status:** Audit complete for public, reader and CMS areas. The CMS was checked in a browser with a local test account in the English locale.
- **Implementation:** Batches 1, 2, 2b, 2c and 3 and the sticky-ad close button are done (uncommitted). Nothing else is approved. See the [approval ledger](#13-decisions-and-approval-ledger).

## Session start checklist

1. Read this file.
2. Run `git status`; preserve uncommitted work.
3. Read `.github/copilot-instructions.md` (project rules) and `README.md`.
4. Check the [approval ledger](#13-decisions-and-approval-ledger) and [change history](#14-change-history).
5. Inspect the relevant code before proposing changes. Do not modify application code without approval.

---

## 1. Overview and stack

Bangla digital newspaper for Bangladesh: one Laravel app with a public portal and an editorial CMS under `/admin`. Primary language Bangla, timezone Asia/Dhaka.

| Area | Technology |
|---|---|
| Server | Laravel 13, Inertia Laravel 3, Fortify (staff auth, 2FA), Wayfinder |
| UI | React 19 (React Compiler on), TypeScript strict, `@inertiajs/react` 3, SSR for public pages |
| Styling | Tailwind CSS 4 (CSS-first, `resources/css/app.css`), shadcn "new-york" on Radix, lucide-react, sonner |
| Editor | TipTap 3 |
| Drag and drop | dnd-kit |
| Build and checks | Vite+ (`vp`): `npm run dev`, `build`, `build:ssr`, `check`, `types:check`, `test`, `i18n:check` |
| Fonts | Hind Siliguri, Noto Serif Bengali, Instrument Sans (self-hosted through `laravel-vite-plugin/fonts`) |

Project rules that limit frontend work (from `.github/copilot-instructions.md`): no package upgrades or swaps; no ESLint, Prettier, Ziggy or second build tool; URLs come from Wayfinder; no `any`; kebab-case file names; reuse `components/ui`.

That file refers to `docs/ARCHITECTURE.md` and `docs/BUILD_PLAYBOOK.md` as authoritative. **Neither exists in the repository** (open question Q1).

## 2. Route and page inventory

`resources/js/app.tsx` picks the layout from the page name.

### Public (`PublicLayout`, `routes/public.php`)

| URL | Page |
|---|---|
| `/` | `public/home` |
| `/news/{id}/{slug?}` | `public/article` |
| `/category/{slug}`, `/latest`, `/tag/{slug}`, `/division/{slug}`, `/district/{slug}`, `/contributor/{slug}` | `public/listing` |
| `/breaking` | `public/breaking` |
| `/search` | `public/search` |
| `/photos`, `/gallery/{id}/{slug?}` | `public/galleries`, `public/gallery` |
| `/video` | `public/video` |
| `/about`, `/contact`, `/privacy-policy`, `/editorial-policy`, `/pages/{page}` | `public/static-page` |
| errors | `public/errors/404`, `500` (no layout) |

Also server-only: sitemaps, RSS, robots, newsletter confirm and unsubscribe, view beacon.

### Reader (`PublicLayout`, `routes/reader.php`, prefix `/account`)

`reader/login`, `register`, `forgot-password`, `reset-password`, `verify-email`, `profile` (`/account`), `bookmarks`.

### Staff authentication (`AuthLayout`)

`admin/auth/login`, `forgot-password`, `reset-password`, `confirm-password`, `two-factor-challenge`, `verify-email`.

### CMS (`AdminLayout`, `routes/admin.php`)

| URL under `/admin` | Page(s) |
|---|---|
| `/` | `admin/dashboard` |
| `/articles` (+ create, edit, show) | `admin/articles/*` |
| `/categories` (+ create, edit), `/tags` | `admin/categories/*`, `admin/tags/index` |
| `/contributors` (+ create, edit) | `admin/contributors/*` |
| `/media`, `/galleries` (+ create, edit), `/external-videos` | `admin/media`, `galleries`, `external-videos` |
| `/homepage`, `/breaking-news`, `/notice-strips` (+ create, edit) | curation |
| `/comments`, `/newsletter`, `/analytics`, `/advertising` | engagement and revenue |
| `/notifications`, `/audit-logs` (+ show) | system |
| `/settings`, `/settings/profile`, `/settings/security` | `admin/settings/*` |
| `/settings/appearance` | routed, not linked from the sidebar |
| `/_kit` | component demo, local environment only |

## 3. Roles and access

- **Anonymous reader:** all public pages, comment as guest (moderated), newsletter, contact.
- **Reader** (guard `reader`): account, bookmarks; email verification required to comment or bookmark.
- **Staff** (guard `web`): full CMS. There is **no RBAC**; every active, verified staff account can do everything.

## 4. Architecture and component structure

```
resources/js/
  pages/{admin,public,reader}/   route components
  layouts/                       admin-layout, public-layout, auth-*, app-* (starter kit)
  components/ui/                 shadcn primitives (excluded from lint and format)
  components/{admin,public,editor,reader}/
  hooks/  lib/  i18n/  types/
  actions/ routes/ wayfinder/    generated, do not edit
```

- **State:** Inertia props plus local `useState`/`useForm`. No global store.
- **Async JSON:** hand-written `fetch` in the media picker, published-article search, slug transliteration, video resolve and notification polling.
- **CMS i18n:** `useT()` with `i18n/en.ts` and `bn.ts`; locale saved server-side. The public site is Bangla only, with strings inline in components.
- **Theme:** `hooks/use-appearance.tsx` (localStorage + cookie). Root templates: `views/app.blade.php` (public, class `public-site`) and `views/admin.blade.php`.

**Maintainability hot spots:** `article-form.tsx` (1262 lines), `advertising/index.tsx` (892), `article-editor.tsx` (833), `homepage/index.tsx` (695). Pagination is implemented five times, Dhaka date formatting several times beside `lib/bangla.ts`, CSRF cookie reading three times.

## 5. Design system and conventions

### Colour tokens (`app.css`)

| Theme | Scope | Primary | Notes |
|---|---|---|---|
| Public light | `.public-site` | `#00604a` | background `#fbfcfb`, ink `#0e1a16`, accent red `#c4141f` (`kicker`, `flag`) |
| Public dark | `.public-site.dark` | `#5fd0ac` | background `#0d1311` |
| CMS light / dark | `:root` / `.dark` | neutral | stock shadcn neutral palette |

### Type, shape, layout

- Public headings (`h1`-`h3`): Noto Serif Bengali with `text-wrap: balance`. Body: Hind Siliguri. CMS in English uses Instrument Sans first.
- Radius `0.625rem`. Article body line height 1.85; reader text size 16-26px.
- Public container `max-w-7xl px-4 py-8`; article `max-w-6xl`; reader `max-w-3xl`; CMS `p-4 md:p-6`.

### Shared CMS components (use these; do not re-create)

`PageHeader`, `DataTable` (sorting, pagination, empty, loading), `FilterBar`, `FormField` and its variants in `form-field.tsx`, `ConfirmDialog`, `Pagination`, `EmptyState`, `StatusBadge`, `SortableList`, `MediaPicker`, `MediaImage`. Several pages bypass them (see CQ-01).

## 6. Responsive standards

Tailwind default breakpoints: `sm` 640, `md` 768, `lg` 1024, `xl` 1280.

- `lg` switches the public header from menu sheet + fixed bottom bar to the desktop nav.
- `md` hides the mobile sticky ad and switches the CMS sidebar from drawer to column.
- `xl` gives the article form and listing pages their side column.

**Standard for new work:** verify at 360x800, 768x1024, 1024x768, 1440x900 and one landscape phone (667x375). No page-level horizontal scroll. Primary touch targets at least 44px high; none below 24x24. Wide tables scroll inside their own container.

## 7. UI/UX and accessibility standards

Target WCAG 2.2 AA.

- Every control has a visible or programmatic label; errors sit next to the field, are linked with `aria-describedby`, set `aria-invalid` and are announced.
- Focus indicator has at least 3:1 contrast. Dialogs trap and restore focus. Menus close on Escape, outside click and navigation.
- One `<main>` per page, sequential headings. Layouts provide `SkipLink` and the `main-content` target (`components/skip-link.tsx`); keep both in new layouts.
- Drawers and menus inside a persistent layout must close on navigation. Build overlays on the Radix dialog, not a hand-made `div`.
- Moving content has a pause control and respects `prefers-reduced-motion`.
- Destructive actions use `ConfirmDialog`; long forms use `useUnsavedChangesGuard`.
- CMS strings go through `useT()`, including `components/editor`.
- Text contrast 4.5:1 (3:1 large), checked in light and dark.

## 8. Performance and code quality standards

- Public visitors should not download CMS code.
- Images: `width`/`height` or an aspect-ratio box; lazy below the fold; eager and high priority for the lead image.
- Load heavy CMS modules (TipTap, dnd-kit) only on pages that use them (already true for TipTap).
- Before finishing: `npm run check`, `npm run types:check`, `npm run test`, `npm run i18n:check`.

### Baseline measured 2026-12-14 (after batch 3)

| Check | Result |
|---|---|
| `tsc --noEmit` | pass |
| `vp check` | pass (178 formatted, 168 linted) |
| `vp test` | 9 files, 23 tests pass |
| `i18n:check` | pass (scope excludes `components/editor`, see I18N-01) |
| PHP tests | not run (frontend changes only) |

| JavaScript loaded by page (build) | Raw | Gzip |
|---|---|---|
| `public/home` | 851 KB | 246 KB |
| `public/article` | 864 KB | 252 KB |
| `admin/dashboard` | 845 KB | 245 KB |
| `admin/articles/create` | 1297 KB | 391 KB |

Core Web Vitals (LCP, CLS, INP) were **not measured**.

---

## 9. Verified audit findings

"Browser" = reproduced in headless Chrome against the local app with seeded fake data. "Code" = established from source, not reproduced.

### Summary of open findings

| ID | Severity | Area | Finding | Evidence |
|---|---|---|---|---|
| F-04 | High | Feedback | Comment and bookmark confirmations appear only in the footer newsletter box | Code |
| PERF-01 | High | Bundle | Public pages ship CMS layouts and CMS translations | Build |
| A11Y-10 | Medium | Advertising, gallery | Duplicate IDs and unlabelled fields | Browser |
| I18N-03 | Medium | CMS English | Wrong or broken English wording | Browser |
| F-06 | Medium | Search | One search adds two history entries | Browser |
| I18N-01 | Medium | Editor | Editor is hard-coded Bangla in English CMS | Browser |
| A11Y-04 | Medium | CMS | Focus ring contrast about 1.5:1 | Browser |
| A11Y-05 | Medium | Forms | Errors not linked or announced | Browser |
| UX-01 | Medium | CMS forms | Unsaved-change warning on only two forms | Code |
| UX-02 | Medium | CMS nav | Sidebar highlight lost on sub-pages | Browser |
| UX-03 | Medium | Article form | Duplicate status block; Save buried mid-sidebar | Browser |
| UX-04 | Medium | CMS / profile | Media chosen by typing a numeric ID | Code |
| UX-05 | Medium | Brand | Laravel logo and favicon shown as site logo (deferred by owner) | Browser |
| I18N-02 | Low | Public dates | Mixed English "PM" and several date formats | Browser |
| A11Y-09 | Low | Public and CMS | Small targets; English "Close" 16x16 | Browser |
| A11Y-11 | Low | CMS | "Archived" badge 4.35:1; profile page has no `h1` | Browser |
| CQ-01 | Low | CMS | Shared components bypassed | Code |

### Resolved or closed

| ID | Outcome | Change | Verified |
|---|---|---|---|
| F-01 | Fixed 2026-12-14 | `search.tsx`: query input is uncontrolled (`defaultValue` + `key`) | Browser: type and submit |
| A11Y-01 | Fixed 2026-12-14 | Notification badge uses `text-white` | Computed colours; no unread notification existed to view |
| F-05 | Fixed 2026-12-14 | `lib/password-rules.ts` writes Bangla help text; `passwordrules` attribute added | Browser and unit tests (production rules only in tests) |
| A11Y-08 | Fixed 2026-12-14 | Password toggle is in the tab order with translated labels. Its focus ring still uses the weak token (A11Y-04) | Browser |
| R-01 | Fixed 2026-12-14 | Close button on the mobile sticky ad, above the creative; stays closed until a full reload. The ad is still tall on landscape phones until closed | Browser and unit test |
| CMS-01 | Fixed 2026-12-14 | `admin-layout.tsx`: header title shrinks, controls do not | Browser at 320-1440px |
| CMS-02 | Fixed 2026-12-14 | `dashboard.tsx`: titles take their own line below `lg` | Browser |
| CMS-03 | Fixed 2026-12-14 | `article-form.tsx` column is `minmax(0,1fr)`; editor breaks long words | Browser, article 20 |
| CMS-04 | Fixed 2026-12-14 | `PageHeader` action row is capped and wraps (all pages using it); `articles/show.tsx` wraps and breaks long words | Browser |
| CMS-05 | Fixed 2026-12-14 | `dashboard.tsx`: card grid column is `minmax(0,1fr)` | Browser at 320-414px |
| CMS-06 | Fixed 2026-12-14 | `pagination.tsx` wraps | Browser: all 11 links visible at 360px |
| F-07 | Fixed 2026-12-14 | `.article-body` uses `overflow-wrap: break-word` | Browser |
| CMS-07 | Fixed 2026-12-14 | `notice-strips/index.tsx`: text takes its own line below `lg` | Browser at 360 and 1440px |
| CMS-08 | Fixed 2026-12-14 | `advertising/index.tsx`: row footers wrap | Browser at 320px |
| F-02 | Fixed 2026-12-14 | Public menu and CMS drawer close when a link is followed or a page loads | Browser: link, current-page link, search, Back, logo |
| F-03 | Fixed 2026-12-14 | `useDismissibleDetails` in `public-layout.tsx` | Browser: Escape, outside click, second menu, child link, tabbing out |
| A11Y-02 | Fixed 2026-12-14 | `gallery.tsx` uses the Radix dialog primitives | Browser: focus, trap, return, arrows, Escape, backdrop, scroll lock, emulated swipe |
| A11Y-06 | Fixed 2026-12-14 | `components/skip-link.tsx` in the public and CMS layouts | Browser: keyboard |
| A11Y-07 | Fixed 2026-12-14 | `SidebarInset` and the article form column are `div`s; the CMS `<main>` excludes the header | Browser: one `<main>` |
| A11Y-03 | **Declined by owner** | No notice strip pause button. WCAG 2.2.2 is knowingly not met | — |

### Details

#### F-04 Action confirmations in the wrong place (High)
- **Where:** `components/public/newsletter-signup.tsx` renders the shared `flash.success`; `CommentController`, `BookmarkController`, reader logout and newsletter confirm set it.
- **Root cause:** the footer newsletter form is the only public consumer of `flash`.
- **Impact:** after posting a comment or saving a bookmark the reader sees nothing nearby and may resubmit.
- **Fix:** one public announcement area (the global toaster, or an inline banner) and remove flash from the newsletter box.
- **Accept:** each action shows one message near the action or in a toast, announced to screen readers.
- **Risk:** medium (newsletter and contact success states depend on it). Reproduce in browser before fixing.

#### PERF-01 CMS code in public bundle (High)
- **Where:** `app.tsx` statically imports `AdminLayout`, `AuthLayout`, `AppLayout`; `AdminLayout` pulls `i18n/en.ts` and `bn.ts` (118 KB chunk).
- **Evidence:** `public/home` loads the `i18n` chunk; total 246 KB gzip.
- **Fix:** split entries, or load CMS layouts lazily per page. Keep `ssr.tsx` in step.
- **Accept:** public pages load no i18n or CMS layout chunk; size recorded before and after.
- **Risk:** medium (layout persistence, SSR hydration).

#### A11Y-10 Duplicate IDs and missing labels (Medium)
- `pages/admin/advertising/index.tsx` builds IDs from field name plus value (`name-new`, `status-active`), so records collide and a label focuses another record's field. Bangla values become dashes. Use the record ID.
- Field errors there appear only as a toast (`<InputError />` gets no message).
- Gallery image caption inputs in `galleries/edit.tsx` have only a placeholder.

#### I18N-03 English CMS wording (Medium)
`i18n/en.ts` reads like machine translation: "the news", "new news", "condition" (status), "department" (category), "the slug", "up to date" (the update button), "editing" (edit), and "last name" labelling the contributor **designation** field. The last one is actively misleading. Needs an editorial pass; check `bn.ts` too.

#### F-06 Two history entries per search (Medium)
Submitting the results-page form adds `?q=...&category=&from=&to=` and then the same URL with sorted parameters, so Back must be pressed twice. **Likely cause, not verified:** Inertia's page URL has reordered query parameters. Predates batch 1.

#### I18N-01 Editor ignores CMS locale (Medium)
- **Where:** `components/editor/article-editor.tsx` (toolbar, dialogs, errors, word count). `scripts/i18n-check.mjs` does not scan `components/editor`.
- **Related:** `password-input.tsx` has English-only `aria-label`; link entry uses `window.prompt`.
- **Fix:** move strings to `i18n`, add the folder to the check. The editor is also used in site settings. **Risk:** low.

#### A11Y-04 Weak focus ring in CMS (Medium)
- **Where:** `--ring: oklch(0.87 0 0)` in `:root`, often drawn at 50% (`ring-ring/50`). Confirmed in browser on the sidebar.
- **Root cause:** token is about 1.48:1 on white before opacity. Dark mode `0.439` is also weak.
- **Fix:** darker ring token. **Visual change across the CMS; needs approval.**

#### A11Y-05 Form errors not associated (Medium)
- **Where:** `components/input-error.tsx` and its callers, `form-field.tsx`.
- **Evidence:** failed reader login: error has no `role`, the input has no `aria-invalid` or `aria-describedby`.
- **Fix:** give `InputError` an id and `role="alert"`; wire it in `FormField` once, then update direct callers; focus the first invalid field.
- **Risk:** low to medium (many callers).

#### UX-01 Unsaved changes (Medium)
`useUnsavedChangesGuard` is used only by `article-form.tsx` and `notice-strip-form.tsx`. Category, contributor, gallery, settings (including static page bodies), homepage and advertising forms can lose input on navigation.

#### UX-02 Sidebar active state (Medium)
`admin-layout.tsx` uses exact-path `isCurrentUrl`, so create, edit and show pages highlight nothing. Use `isCurrentOrParentUrl` for modules (keep exact match for Dashboard and the two settings entries, whose URLs nest). Galleries/Media and the two Settings items also share icons.

#### UX-03 Article form layout (Medium)
`article-form.tsx` renders two status cards with the same badge (about lines 643 and 715). The Save button sits in the second card; below `xl` it follows the whole body and SEO sections. The publication date fields also omit the "Dhaka time" hint that `DateTimeField` shows. Server conversion is correct.

#### UX-04 Numeric media IDs (Medium)
`reader/profile.tsx` asks readers for a "profile picture media ID"; `admin/settings/index.tsx` asks for a logo media ID. Use `MediaPicker` in the CMS. For readers, decide between an upload and removing the field (needs backend work).

#### UX-05 Default brand assets (Medium)
`PublicSiteSettings.php:44` falls back to `apple-touch-icon.png`, which is the Laravel mark, as are the favicons. **Needs real logo files from the owner.**

#### I18N-02 Date formats (Low)
Cards show "১২:২৮ PM"; the homepage timeline shows "দুপুর ১২:২৮"; search shows seconds. Use `lib/bangla.ts` everywhere. `article-form.tsx:625` also hard-codes `jananews24.com/`.

#### A11Y-09 Small targets (Low)
Sheet and dialog close button 16x16 with English "Close"; login/register links 20px high; checkboxes 13-16px (their labels enlarge the target); CMS drag handles 20x20.

#### A11Y-11 Minor CMS accessibility (Low)
The "Archived" badge is 4.35:1; `/admin/settings/profile` has no `h1`.

#### CQ-01 Bypassed components (Low)
`articles/index.tsx`, `dashboard.tsx` and `analytics` build their own headers and tables; comments, settings and search use raw inputs and selects with differing heights and no focus style classes.

## 10. Potential risks and recommendations

### Potential risks (not confirmed)

| ID | Risk | Evidence so far |
|---|---|---|
| RK-01 | Hydration mismatch on `/account/login` | React warning in dev console; cause not found |
| RK-02 | `createRoot()` called twice on every public page | Dev console; `app.tsx` loaded twice (second with `?t=`), likely HMR only. Re-test on a production build |
| RK-03 | Layout shift from images without `width`/`height` | 18 of 22 on `/latest`; most have aspect-ratio classes; CLS not measured. Article lead image has neither |
| RK-04 | Heavy images on small screens | Single URL per image, no `srcset`, although variants are generated; lead image has no `fetchpriority` |
| RK-05 | Repeated identical CMS flash shows no toast | `FlashToaster` effect depends only on the message strings |
| RK-06 | `FilterBar` may reset typing or cancel its debounce | Effect depends on `filters` and `initialValues`, recreated by callers on render |
| RK-07 | Media picker "Loading" and pagination races | No focus handling after page change; upload input is `sr-only` with no visible focus |
| RK-08 | Analytics bar chart is inaccessible | `role="img"` hides values; tooltips are `title` only |

### Improvements (optional)

- IM-01 Desktop category nav wraps to two rows with 16+ categories: add a "more" menu.
- IM-02 Ticker scrolls horizontally with a hidden overflow cue: add a fade.
- IM-03 Consolidate pagination, date formatting and CSRF helpers.
- IM-04 Split `article-form.tsx` into section components.
- IM-05 Breadcrumb separators should be `aria-hidden`.
- IM-06 Remove unused starter-kit layouts (`app-header`, `auth-card`, `auth-split`) after confirming they are unused.

## 11. Prioritized roadmap

Each batch is small and separately approvable.

| Batch | Contents | Type | Size |
|---|---|---|---|
| 1 | F-01, A11Y-01, F-05, A11Y-08, R-01 | **Done** | — |
| 2 | CMS-01, CMS-02, CMS-03, CMS-04 | **Done** | — |
| 2b | CMS-05, CMS-06, F-07 | **Done** | — |
| 2c | CMS-07, CMS-08 | **Done** | — |
| 3 | F-02, F-03, A11Y-02, A11Y-06, A11Y-07 | **Done** | — |
| 4 | F-04, A11Y-05, A11Y-10, F-06 | Essential feedback and forms | Medium |
| 5 | PERF-01 | Essential performance | Medium |
| 6 | A11Y-04, UX-05 | Needs design approval or files | Small |
| 7 | UX-01, UX-02, UX-03, I18N-01, I18N-03 | CMS usability | Medium |
| 8 | UX-04, I18N-02, A11Y-09, A11Y-11, CQ-01, IM-* | Optional | Varies |

## 12. Testing and regression strategy

Existing: Vitest (`lib`, `i18n`, unsaved-changes hook, `ad-slot`, `article-body`, `notice-strip`) and Pest feature tests (`tests/Feature`, use the `jananews_test` database, which they rebuild). There are no browser or visual tests.

For every approved batch:

1. `npm run check`, `npm run types:check`, `npm run test`, `npm run i18n:check`.
2. Add a Vitest test for any logic changed; run related Pest tests if props or routes change.
3. Check affected pages at the viewports in section 6, light and dark, with keyboard only.
4. Watch the console; check SSR output for public pages.
5. For long-content changes, try long Bangla and unbroken English titles, long names and emails, large counts, empty lists and validation errors.

### Phone-width sweep

After batch 2c, 31 CMS and 15 public pages were checked at 320, 360 and 414px (138 combinations) for content that is cut off or spills out of its box. Nothing was found. The check does not look inside closed dialogs or menus, and it used the English CMS locale.

### Verified as working in the CMS

At 360, 768 and 1440px: no page-level horizontal scroll on list pages; delete confirmation and media picker fit the screen and take focus (no destructive action was run).

### Not yet verified

- CMS in the Bangla locale, saving or deleting anything, toasts, drag and drop, TipTap editing, uploads.
- Screen reader behaviour, Firefox and Safari, real devices, touch gestures.
- Slow network, failed requests, production build and production SSR.
- Very long names, emails and large numbers (seed data is mostly moderate).
- Core Web Vitals.

## 13. Decisions and approval ledger

| Date | Item | Decision | By |
|---|---|---|---|
| 2026-12-14 | Audit and this document | Requested | Owner |
| 2026-12-14 | CMS browser check | Local test login supplied (credentials are not recorded here) | Owner |
| 2026-12-14 | Batch 1 (F-01, A11Y-01, F-05, A11Y-08) | **Approved**, done | Owner |
| 2026-12-14 | Sticky ad close button (R-01) | **Approved**, done | Owner |
| 2026-12-14 | Notice strip pause button (A11Y-03) | **Declined** | Owner |
| 2026-12-14 | Real logo and favicon (UX-05) | Deferred: "not yet" | Owner |
| 2026-12-14 | Batch 2 (CMS-01 to 04) | **Approved**, done | Owner |
| 2026-12-14 | Batch 2b (CMS-05, CMS-06, F-07) | **Approved**, done | Owner |
| 2026-12-14 | Batch 2c (CMS-07, CMS-08) | **Approved**, done | Owner |
| 2026-12-14 | Batch 3 (F-02, F-03, A11Y-02, A11Y-06, A11Y-07) | **Approved**, done | Owner |
| — | Batches 4-8 | Not approved | — |

### Open questions

- **Q1** Where are `docs/ARCHITECTURE.md` and `docs/BUILD_PLAYBOOK.md`?
- **Q5** Should readers upload avatars, or should the field be removed?
- **Q6** `database/seeders/FakeDataSeeder.php` is untracked: keep or commit?

## 14. Change history

| Date | Change |
|---|---|
| 2026-12-14 | Initial audit and documentation. No application code changed. |
| 2026-12-14 | Batch 1 and sticky ad close button implemented. CMS browser audit added (CMS-01 to 04, A11Y-10, A11Y-11, I18N-03, F-06). |
| 2026-12-14 | Batch 2 implemented. Added CMS-05, CMS-06 (missed by the first CMS pass) and F-07. |
| 2026-12-14 | Batch 2b implemented. Full phone-width sweep added CMS-07 and CMS-08. |
| 2026-12-14 | Batch 2c implemented. Phone-width sweep is clean. |
| 2026-12-14 | Batch 3 implemented. |
