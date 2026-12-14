# JanaNews24 Frontend Reference

The central reference for frontend work on this project. Read it before changing any UI, then re-check the code it cites: an audit goes stale.

> **Git:** `.gitignore` line 47 ignores `/docs`; this file was force-added and is tracked. Other new files under `/docs` are still ignored.

- **Audit date:** 2026-12-14, commit `2022224` (branch `main`)
- **Status:** Audit complete for public, reader and CMS areas. The CMS was checked in a browser with a local test account in the English locale.
- **Implementation:** Batches 1 to 5, 7 and 8 and the F-08 fix are committed on `main` and pushed. The focus ring part of batch 6 is also committed and pushed; the logo part waits for files, and the reader half of UX-04 awaits a decision (Q5). See the [approval ledger](#13-decisions-and-approval-ledger). Batch 9 (reader experience, reported by the owner) is committed and pushed. Batch 10 (visual audit of every page) is committed and pushed.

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

`lib/layout-area.ts` maps the page name to a layout for both entries. `app.tsx` bundles only `PublicLayout` and fetches the auth, CMS and default layouts from `resolve`; `ssr.tsx` imports all of them.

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

`PageHeader`, `DataTable` (sorting, pagination, empty, loading), `FilterBar`, `FormField` and its variants in `form-field.tsx`, `ConfirmDialog`, `Pagination`, `EmptyState`, `StatusBadge`, `SortableList`, `MediaPicker`, `MediaImage`. Native selects and textareas take their classes from `lib/control-styles.ts`.

Public pages share `components/public/pagination.tsx`, `hooks/use-date-time.ts` (one date style, from `lib/bangla.ts`) and `lib/csrf.ts` for `fetch` requests.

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
- Destructive actions use `ConfirmDialog`.
- Every CMS editing form warns before unsaved input is lost. On a CMS page, report the form with `useTrackUnsavedChanges(dirty && !processing)`, or put `<TrackFormChanges />` inside an Inertia `<Form setDefaultsOnSuccess>` (`components/admin/unsaved-changes.tsx`). The article and notice forms call `useUnsavedChangesGuard` themselves; do not also track them.
- Code that must act on browser Back before the router uses `interceptPopstate` (`lib/popstate-interceptor.ts`), not its own `popstate` listener, which would run too late.
- CMS module links stay highlighted on create, edit and show pages.
- CMS strings go through `useT()`, including `components/editor`.
- CMS English is sentence case and says article (not news), category (not department) and status (not condition). Put values inside the string (`'{count} photos'`), never beside it; a test checks both locales use the same placeholders.
- Put `InputError` directly after its control (or the control's wrapper); it wires up `aria-describedby` and `aria-invalid` itself.
- Public and reader confirmations: flash `success` or `error` from the controller; `usePublicFlash` shows it. Do not print `flash` in a component.
- Text contrast 4.5:1 (3:1 large), checked in light and dark.

## 8. Performance and code quality standards

- Public visitors must not download CMS code: never statically import a staff layout, `i18n` or `components/admin` from `app.tsx` or public and reader code.
- Images: `width`/`height` or an aspect-ratio box; lazy below the fold; eager and high priority for the lead image.
- Load heavy CMS modules (TipTap, dnd-kit) only on pages that use them (already true for TipTap).
- Before finishing: `npm run check`, `npm run types:check`, `npm run test`, `npm run i18n:check`.

### Baseline measured 2026-12-14 (after batch 7)

| Check | Result |
|---|---|
| `tsc --noEmit` | pass |
| `vp check` | pass (206 formatted, 196 linted) |
| `vp test` | 16 files, 47 tests pass |
| `i18n:check` | pass |
| PHP tests | 189 pass (after the merge; not re-run since, no PHP changes) |

Page weights below were measured after batch 5.

| JavaScript loaded by page (build) | Before batch 5 (raw / gzip) | After (raw / gzip) |
|---|---|---|
| `public/home` | 862 / 249 KB | 596 / 185 KB |
| `public/article` | 875 / 255 KB | 609 / 191 KB |
| `reader/login` | 855 / 248 KB | 589 / 184 KB |
| `admin/dashboard` | 856 / 248 KB | 850 / 255 KB |
| `admin/articles/create` | 1317 / 396 KB | 1311 / 403 KB |
| `admin/auth/login` | 860 / 251 KB | 741 / 228 KB |

CMS pages now load more, smaller files (dashboard 26 to 49), and the CMS layout is not preloaded by the Blade template, so the first CMS load makes one later request.

Core Web Vitals (LCP, CLS, INP) were **not measured**.

---

## 9. Verified audit findings

"Browser" = reproduced in headless Chrome against the local app with seeded fake data. "Code" = established from source, not reproduced.

### Reader experience findings (2026-12-14)
The first audit checked code, accessibility and overflow, and did not judge the public pages while scrolling and hovering. The owner reported the first four below.

| ID | Status | Finding |
|---|---|---|
| RX-01 | Fixed, batch 9 | Header did not stay on screen. Now the category row (desktop) and the masthead (below `lg`) are sticky |
| RX-02 | Fixed, batch 9 | Breaking bar had a horizontal scrollbar. Now it moves by itself, pauses on hover, focus or its button, and stays still with reduced motion |
| RX-03 | Fixed, batch 9 | Related articles sidebar scrolled away. Now sticky from `lg` |
| RX-04 | Fixed, batch 9 | Category submenus needed a click. Now open on mouse hover; touch and keyboard unchanged |
| RX-05 | Fixed, batch 9 | Public focus ring about 2.5:1 at half opacity. Now solid |
| RX-06 | Fixed, batch 10 | No headline on the first screen. The home lead now sits image-beside-headline; the article top ad follows the byline; the listing top ad follows the first row |
| RX-07 | Fixed, batch 10 | Phone screen crowding. Shorter masthead; the bottom bar steps aside while scrolling down and the sticky ad drops to the edge |
| RX-08 | Fixed, batch 10 | Video cards: picture first, three across, with category and date |
| RX-09 | Fixed, batch 10 | Notice strip uses the dark band colour, not breaking-news red |
| RX-10 | Fixed, batch 10 | Icon arrows in the menu; Bangla digits in gallery and comment counts |
| RX-11 | Fixed, batch 10 | Image ads reserved their desktop height on phones, leaving blank gaps |
| RX-12 | Fixed, batch 10 | Sticky ad covered reader sign-in and account forms |
| RX-13 | Fixed, batch 10 | Reader profile asked for a media ID. Field removed, stored value kept (upload still needs backend, Q5) |
| RX-14 | Fixed, batch 10 | Article breadcrumb repeated the headline; the 404 page offered only the home page |
| CX-01 | Fixed, batch 10 | Solid red delete button on every CMS row. Rows use an outline; the confirming button stays solid |
| CX-02 | Fixed, batch 10 | CMS filters filled a phone screen. All but search fold behind a button below `md` |
| CX-03 | Fixed, batch 10 | Bangla CMS messages showed English digits |
| CX-04 | Fixed, batch 10 | Article editor cover image broke (frontend guard; cause is BE-04) |
| CX-05 | Fixed, batch 10 | Truncated CMS title on phones; two `h1`s on the article view |
| BE-04 | Open, backend | The admin article form receives image variants as storage paths, not URLs (`ArticleController`, `$media->variants`) |
| BE-05 | Question, backend | The CMS offers Delete on the system categories (home, latest, breaking). Should that be allowed? Not tried |
| RX-15 | Open | CMS article table still scrolls sideways on phones |
| RX-16 | Open, content | Wide banner creatives are unreadable on phones; needs phone-sized ad images |

**Testing note:** `jananews_test` is on a shared server and is reset by test runs. For browser checks, run a private `mysqld` in a temporary folder.

### Summary of open findings

| ID | Severity | Area | Finding | Evidence |
|---|---|---|---|---|
| A11Y-04 | Fixed 2026-12-14 | Darker CMS focus ring; notice and article editors now show focus; invalid fields and destructive buttons keep the standard ring | Browser (test copy) |
| BE-01 | High | Backend: galleries | Creating a gallery always fails with a server error | Browser |
| UX-04 | Low | Reader profile | Profile picture is chosen by typing a numeric media ID (CMS logo fixed) | Code |
| BE-02 | High | Backend: staff auth | Password confirmation always returns a server error, blocking Security settings | Browser |
| BE-03 | Medium | Backend: settings | An empty slogan, logo or meta description cannot be saved (server error) | Browser and test database |
| UX-05 | Medium | Brand | Laravel logo and favicon shown as site logo (deferred by owner) | Browser |

### Resolved or closed

| ID | Outcome | Change | Verified |
|---|---|---|---|
| F-01 | Fixed 2026-12-14 | `search.tsx`: query input is uncontrolled (`defaultValue` + `key`) | Browser: type and submit |
| A11Y-01 | Fixed 2026-12-14 | Notification badge uses `text-white` | Computed colours; no unread notification existed to view |
| F-05 | Fixed 2026-12-14 | `lib/password-rules.ts` writes Bangla help text; `passwordrules` attribute added | Browser and unit tests (production rules only in tests) |
| A11Y-08 | Fixed 2026-12-14 | Password toggle is in the tab order with translated labels. | Browser |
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
| F-04 | Fixed 2026-12-14 | `hooks/use-public-flash.ts` shows a top toast; the newsletter and contact forms no longer print their own copy; the comment box clears after sending | Production build: bookmark add and remove, comment, full page load |
| A11Y-05 | Fixed 2026-12-14 | `InputError` announces itself and links to the control before it; `useFocusFirstError` focuses the first invalid field | Production build: reader login, register, CMS login, campaign form |
| A11Y-10 | Fixed 2026-12-14 | Advertising fields use `useId` and show errors inline (`useFormContext`); gallery captions labelled | Browser: no duplicate IDs or unlabelled fields |
| F-06 | Fixed 2026-12-14 | Results-page search submits through Inertia | Production build: one entry, Back and Forward. A shared link with unsorted parameters was not re-tested |
| I18N-01 | Fixed upstream (`fcaa919`) | The colleague's editor rewrite moved editor strings into `i18n` | Code; not checked in a browser |
| PERF-01 | Fixed 2026-12-14 | Staff layouts and CMS translations load on demand | Production build with SSR: public pages load neither; layouts, persistence, login and logout work; no console errors |
| I18N-03 | Fixed 2026-12-14 | English CMS strings rewritten; values moved inside strings in both locales. Unused `message_*` keys were left as they were | Test copy: counts and labels in both locales |
| UX-01 | Fixed 2026-12-14 | One guard in the CMS layout covers category, contributor, gallery, site settings, homepage and advertising forms. Browser Back was not held back on any form, including article and notice; fixed | Test copy: warned after edit, not after save or when untouched; Back; reload prompt |
| UX-02 | Fixed 2026-12-14 | Module links stay highlighted on sub-pages; galleries and site settings have their own icons | Test copy |
| UX-03 | Fixed 2026-12-14 | One publication card; below `xl` the Save button is in a bar fixed to the bottom of the screen; public date shows the Dhaka hint | Test copy at 320, 390, 1024 and 1440px, keyboard at 390px |
| UX-06 | Fixed 2026-12-14 | Tags, breaking news, external videos, media edit dialog, profile, password and comment moderation report unsaved changes | Test copy |
| I18N-02 | Fixed 2026-12-14 | One Bangla date and time style on the public site; the search preview no longer shows a fixed domain | Test copy with SSR: no console errors |
| A11Y-09 | Fixed 2026-12-14 | Close buttons 32px with translated labels, drag handles 32px, text links 24px, checkboxes 16px (their rows are 24px) | Test copy |
| A11Y-11 | Fixed 2026-12-14 | Darker text on Archived badges and appearance tabs; settings pages have an `h1` | Test copy |
| CQ-01 | Fixed 2026-12-14 | Article list uses `DataTable`; dashboard and analytics use `PageHeader`; native controls share focus styles. Analytics charts and the audit and newsletter tables stay custom | Test copy |
| IM-01 to 06 | Done 2026-12-14 | "আরও" menu on one navigation row; ticker fade; shared helpers; article form split into `components/admin/article-sections/`; hidden breadcrumb slashes; four unused starter-kit files removed | Test copy at 1024 to 1440px; article create, save and reload |
| F-08 | Fixed 2026-12-14 | Saved byline IDs are converted to numbers when the article form loads | Unit test; test copy: ticked on open, save and remove |
| A11Y-03 | **Declined by owner** | No notice strip pause button. WCAG 2.2.2 is knowingly not met | — |

### Details

#### A11Y-04 Weak focus ring in CMS (Fixed 2026-12-14)
- **Was:** `--ring` about 1.5:1 on white before the usual 50% opacity; dark mode also weak. The notice editor had no focus indicator, and `outline-none` on the article editor hid its outline.
- **Now:** `--ring` is `oklch(0.205 0 0)` in light and `oklch(0.87 0 0)` in dark, so the 50% halo is above 3:1 (calculated: about 3.4:1 on white). `--sidebar-ring` is `0.556` and `0.708`. The public site sets its own `--ring` and keeps its green.
- **Checked:** fields, buttons, sidebar, invalid field, both editors, one dark mode field. Destructive buttons, checkboxes, switches and dialog close buttons were not checked one by one.
- **Also found:** the public green ring at 50% is about 2.5:1 (calculated, not changed). Menu items show focus only as a pale background (not changed).

#### BE-01 Gallery creation fails (High, backend)
`app/Domains/Media/Actions/SaveGallery.php` builds the audit snapshot from a new model whose `status` is still unset (the default comes from the database), so `$gallery->status->value` throws and the transaction rolls back. Reproduced on the test database; the code is unchanged by the frontend batches. **Not fixed: PHP, needs approval.** Setting the status when the model is created would fix it.

#### BE-02 Password confirmation fails (High, backend)
Fortify's username field is `login`, which is not a column, so confirming a password runs `where login is null` and errors. Change password and two-step verification cannot be reached once confirmation is required. **Needs a backend fix.**

#### BE-03 Empty site settings cannot be saved (Medium, backend)
An empty slogan, logo or default meta description reaches the database as `null`, and `site_settings.setting_value` does not allow it, so the Site and SEO tabs can fail. Making the column nullable fixed both cases on the test database. The Remove logo button was left out for this reason.

#### UX-04 Reader profile picture (Low)
`reader/profile.tsx` asks readers for a media ID. Decide between an upload and removing the field (Q5); both need backend work.

---

## 10. Potential risks and recommendations

### Potential risks (not confirmed)

| ID | Risk | Evidence so far |
|---|---|---|
| RK-01 | Hydration warning on `/account/login`, seen in the dev server only | A production build with SSR showed no warning |
| RK-02 | Closed: the double `createRoot()` is a dev-server effect only (see the note under change history) | Production build showed no warning |
| RK-03 | Layout shift from images without `width`/`height` | 18 of 22 on `/latest`; most have aspect-ratio classes; CLS not measured. Article lead image has neither |
| RK-04 | Heavy images on small screens | Single URL per image, no `srcset`, although variants are generated; lead image has no `fetchpriority` |
| RK-05 | Repeated identical CMS flash shows no toast | `FlashToaster` effect depends only on the message strings |
| RK-06 | `FilterBar` may reset typing or cancel its debounce | Effect depends on `filters` and `initialValues`, recreated by callers on render |
| RK-07 | Media picker "Loading" and pagination races | No focus handling after page change; upload input is `sr-only` with no visible focus |
| RK-08 | Analytics bar chart is inaccessible | `role="img"` hides values; tooltips are `title` only |

### Improvements

IM-01 to IM-06 are done (see section 9).

## 11. Prioritized roadmap

Each batch is small and separately approvable.

| Batch | Contents | Type | Size |
|---|---|---|---|
| 1 | F-01, A11Y-01, F-05, A11Y-08, R-01 | **Done** | — |
| 2 | CMS-01, CMS-02, CMS-03, CMS-04 | **Done** | — |
| 2b | CMS-05, CMS-06, F-07 | **Done** | — |
| 2c | CMS-07, CMS-08 | **Done** | — |
| 3 | F-02, F-03, A11Y-02, A11Y-06, A11Y-07 | **Done** | — |
| 4 | F-04, A11Y-05, A11Y-10, F-06 | **Done** | — |
| 5 | PERF-01 | **Done** | — |
| — | BE-01, BE-02, BE-03 | Backend fixes | Small |
| 6 | A11Y-04 (done), UX-05 | UX-05 needs files | Small |
| 7 | UX-01, UX-02, UX-03, I18N-01, I18N-03 | **Done** | — |
| 8 | UX-04 (CMS), UX-06, I18N-02, A11Y-09, A11Y-11, CQ-01, IM-* | **Done** | — |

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

### Testing CMS saves safely

Build a copy of the project outside the repository, point its `.env` at `jananews_test` with file cache and sessions, and serve it on another port. The full seeder needs geography files that are not in the repository; `CategorySeeder`, `HomepageSectionSeeder` and `SiteSettingSeeder` run on their own.

### Not yet verified

- Deleting, drag and drop, uploads and media picking in the CMS; most of the Bangla CMS locale.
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
| 2026-12-14 | Commit batches 1-3 with this document; pull and check for conflicts | **Approved**, done | Owner |
| 2026-12-14 | Batch 4 (F-04, A11Y-05, A11Y-10, F-06) | **Approved**, done | Owner |
| 2026-12-14 | Commit batch 4; keep all work on `main` | **Approved**, done | Owner |
| 2026-12-14 | Batch 5 (PERF-01) | **Approved**, done | Owner |
| 2026-12-14 | Commit and push batches 1-5 | **Approved**, done | Owner |
| 2026-12-14 | Batch 7 (UX-01, UX-02, UX-03, I18N-03) | **Approved**, done, committed and pushed | Owner |
| 2026-12-14 | Gallery creation bug (BE-01) | To be passed to the colleague; no change made here | Owner |
| 2026-12-14 | Batch 8 | **Approved**, done, committed and pushed | Owner |
| 2026-12-14 | Byline fix (F-08) | **Approved**, done, committed and pushed | Owner |
| 2026-12-14 | BE-02 and BE-03 | To be passed to the colleague; no change made here | Owner |
| 2026-12-14 | Batch 6, focus ring only (A11Y-04) | **Approved**, done, committed and pushed | Owner |
| 2026-12-14 | Batch 9: public focus ring, RX-01 to RX-04 | **Approved**, done, committed and pushed | Owner |
| 2026-12-14 | Batch 10: headline, phone and video fixes, then a full visual audit with fixes | **Approved**, done, committed and pushed | Owner |
| — | UX-05, Q5 | Not approved or undecided | — |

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
| 2026-12-14 | Merged `main` (WebP media conversion, editor toolbar rewrite). One conflict in `article-editor.tsx`, resolved. |
| 2026-12-14 | Batch 4 implemented. |

### Dev server note

After `app.tsx` is edited, the running Vite dev server can load it twice (`app.tsx` and `app.tsx?t=...`), which starts two copies of the app: duplicate toasts and stuck navigation. Restart `composer dev` before judging behaviour; a production build does not do this (this explains RK-02).

2026-12-14: batch 4 committed, work consolidated on `main`, batch 5 implemented.
| 2026-12-14 | Batch 7 implemented. Browser Back protection fixed; BE-01 and UX-06 found. |
| 2026-12-14 | Batch 8 implemented. Fixed a batch 7 wording slip (the article list's category column read "Division"). F-08, BE-02 and BE-03 found. |
| 2026-12-14 | A11Y-04 fixed. Corrected the cover image button, which read "Election" in English, and a test file that failed the translation check. |
| 2026-12-14 | Batch 9 implemented. RX-06 to RX-10 recorded from a visual pass with sample content. |
| 2026-12-14 | Batch 10 implemented after a sweep of public, reader and CMS pages at desktop and phone size, public pages also in dark mode. |
