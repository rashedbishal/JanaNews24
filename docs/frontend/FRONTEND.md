# JanaNews24 Frontend Reference

The central reference for frontend work on this project. Read it before changing any UI, then re-check the code it cites: an audit goes stale.

> **Git:** `/docs` is no longer git-ignored. This file and everything under `docs/backend/` are tracked.

- **Audit date:** 2026-12-14, commit `2022224` (branch `main`)
- **Status:** Audit complete for public, reader and CMS areas, checked in a browser in both CMS locales.
- **Implementation (as of 2026-12-20, evening):** batches 1 to 5 and 7 to 13, the field limits (Q7), F-08, RK-08, the logo and favicon (UX-05) and the phone layout fixes are committed and pushed on `main` (`55c8c83`), on top of the colleague's roles and permissions, chunked uploads and CMS rework. See the [approval ledger](#13-decisions-and-approval-ledger).
- **Update 2026-12-15 (second pass):** the Chrome extension was connected. BE-01, BE-02 and the 2FA toggle were confirmed in a browser, the Bangla CMS was checked on every page, and batch 11 was implemented (since committed).
- **Update 2026-12-15 (first pass):** the colleague's commits `1f0841c`, `066eeee` and `fbc475e` fixed BE-01, BE-02 and BE-03 and added a two-step verification toggle to the CMS Security page.

## Where we left off (2026-12-20, evening)

**State:** `origin/main` is at `55c8c83`; everything is committed and pushed. The owner ran `php artisan migrate` on the shared database, set `APP_URL` in the local `.env` to the LAN address (change it if the IP changes), and confirmed `/latest` is fixed on the phone.

**Admin review of the colleague's new pages (done 2026-12-20, private test copy):** permissions are enforced (pages outside an admin's grants return 403, the sidebar hides them, view-only screens hide actions), uploads work including the resumable path, the CMS logo is intact, and no script errors were seen. AA-01 to AA-06 were fixed the same evening:

| ID | Fix |
|---|---|
| AA-01 | Admin account and password reset forms warn before unsaved input is lost |
| AA-02 | The accounts list uses `DataTable`, so it shows cards on phones |
| AA-03 | No nested `<main>` on the account pages or the 403 page |
| AA-04 | Account form uses `TextField`/`TextareaField` with counters: name and designation 150, email 191, phone 20, bio 500. **Server still allows an unlimited bio** (colleague: `AdminAccountSaveRequest`, `max:500` as in `ProfileUpdateRequest`) |
| AA-05 | Password fields have show/hide. A rules hint needs a `passwordRules` prop from `AdminAccountController` (colleague) |
| AA-06 | Advertising shows the create forms and how-to note only with the create permission |

**Still open:** AA-07: the server accepts "edit" or "create" permissions without "view"; what such an account then sees was not tested (colleague).

**Owner is still testing:** NVDA (repeated login error, character counter, analytics table), slow network, Firefox, Safari and real phones.

**Decided 2026-12-20:** pictures on static pages open full screen (done); below `lg`, scrolling down leaves only the breaking bar (done); the logo colour will be looked at later.

**Done after those decisions:** the above, "Remove logo" in Site settings, and a solid outline on keyboard-focused menu items.

**English CMS shows Bangla names (checked, not changed):** the homepage Layout options are written in Bangla in `HomepageController` (around line 79), and ad placement and page type names in `config/ads.php`. Fix in the backend, or translate by key in the frontend.

**Waiting for a live site:** INP and Core Web Vitals, registration by emailed code, and the over-limit query (Q7) before the first deploy.

**With the backend developer (sent by the owner 2026-12-20):** the bio limit (AA-04), the password rules prop (AA-05), AA-07, review of `SearchSuggestionController`, and removing the unused reader avatar. BE-04 is fixed. BE-05 is accepted as is: deleting categories needs its own permission, which the client will not be given.

**Collected 2026-12-20, previously missing or only in passing:**
- Shared database: 1 `super_admin`, 10 `admin` accounts, 2 permission grants in total. An admin without grants can use little beyond the dashboard, profile and password. Assign grants at `/admin/admin-users` as the super admin.
- Empty slogan save (BE-03) was never tried in a browser.
- RK-01: hydration warning on `/account/login` in the dev server only.
- `npm run check` fails on the formatting of files under `docs/`.
- `.github/copilot-instructions.md` still names `docs/ARCHITECTURE.md` and `docs/BUILD_PLAYBOOK.md` (they are under `docs/backend/`); ARCHITECTURE still describes a pause control on notice strips.
- Admin features not tried: video upload, interrupted and resumed uploads, account deactivation and deletion, tablet width.

**Before the first deploy:** `APP_URL` must be the real address (picture links are built from it); back up the database before `2026_12_19_000003_split_admin_permissions`; create the first super admin with `php artisan admin:bootstrap-super-admin`; run the Laravel scheduler (publishing, notifications, analytics, upload clean-up depend on it); run the over-limit query (Q7); measure Core Web Vitals.

**Dev environment (rebuild after a reboot; the scratchpad may be cleared):** follow the private-database recipe in the assistant's memory (`private-test-database`). After an upstream update, run `migrate` on the private copy, and make sure the copy has `storage/app/private` (Site settings fails without it). Staff accounts now need a role: set the demo admin to `super_admin` with `forceFill`. PHP tests run from the real repo with `DB_*` pointed at the private server, never the shared one.

**Browser testing notes:** headless Chrome with mobile emulation (driven over its debugging port) is more reliable than the extension, and is the only way here to see a phone zoom out. Block `*/media/*` to test failed pictures.

### Next session (planned 2026-12-21)

**Assistant, each needs the owner's go-ahead:**
1. Item 9: correct the two paths in `.github/copilot-instructions.md` (`docs/backend/ARCHITECTURE.md`, `docs/backend/BUILD_PLAYBOOK.md`) and remove the pause control sentence about notice strips in ARCHITECTURE. Shared files: tell the colleague.
2. Bangla names in the English CMS: translate by key in the frontend, or leave to the colleague (not decided).
3. Act on the owner's test results.

**Later, no date:** logo colour and a larger or SVG logo file.

**Owner's test steps.** Run `composer dev`; other devices use `http://<LAN address>:8000`. Note device and browser and take a screenshot when something fails.

| Area | Do | Expect |
|---|---|---|
| NVDA login error | `/admin/login` and `/account/login`: submit a wrong password three times | The error is read every time |
| NVDA counter | `/admin/articles/create`: type a title past 108 characters, pause | Characters left are read |
| NVDA analytics | `/admin/analytics`: press `T`, then `Ctrl+Alt+arrows` | A table of dates and views |
| Slow network | DevTools > Network > Slow 4G; reload home and an article | Text first, no large jumps |
| Picker retry | `/admin/articles/create`: set Offline, open the cover picture picker, go online, press Try again | Error and button, then pictures load |
| Phone header | Home: scroll down, then up | Only the breaking bar going down; all of it going up |
| Breaking bar | Swipe it, then tap a headline | Follows the finger without opening; tap opens |
| Photos | Article photo: tap, swipe, close. Also a picture added to About | Opens full screen, swipes, closes |
| Layout | Phone upright and sideways: `/latest`, `/search` | No sideways scroll |
| Video upload | Photos and media > Video upload, MP4 or WebM | Appears in the list |
| Resume | Reload the same tab mid-upload, choose the same file, upload | Continues from where it stopped |
| Accounts | Create a test account, deactivate, try to log in; activate, log in; delete | Refused, then works, then refused |
| Logo | Site settings: choose, save, check site; Remove logo, save, check | Logo appears, then goes |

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
| Server | Laravel 13, Inertia Laravel 3, Fortify (staff auth), Wayfinder |
| UI | React 19 (React Compiler on), TypeScript strict, `@inertiajs/react` 3, SSR for public pages |
| Styling | Tailwind CSS 4 (CSS-first, `resources/css/app.css`), shadcn "new-york" on Radix, lucide-react, sonner |
| Editor | TipTap 3 |
| Drag and drop | dnd-kit |
| Build and checks | Vite+ (`vp`): `npm run dev`, `build`, `build:ssr`, `check`, `types:check`, `test`, `i18n:check` |
| Fonts | Hind Siliguri, Noto Serif Bengali, Instrument Sans (self-hosted through `laravel-vite-plugin/fonts`) |

Project rules that limit frontend work (from `.github/copilot-instructions.md`): no package upgrades or swaps; no ESLint, Prettier, Ziggy or second build tool; URLs come from Wayfinder; no `any`; kebab-case file names; reuse `components/ui`.

That file refers to `docs/ARCHITECTURE.md` and `docs/BUILD_PLAYBOOK.md` as authoritative. Both now exist, but at `docs/backend/ARCHITECTURE.md` and `docs/backend/BUILD_PLAYBOOK.md`; the paths in `.github/copilot-instructions.md` were not updated. They have not yet been read for frontend rules (see Q1).

Local development can run on SQLite (`README.md`, "Temporary local SQLite"; commit `49a40e3`). SQLite skips the MySQL ngram search index and check constraints, so check search and those rules on MySQL.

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

`admin/auth/login`, `forgot-password`, `reset-password`, `verify-email`. Staff two-step verification and password confirmation were removed upstream (`58fe0b4`).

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
| `/settings`, `/settings/profile`, `/settings/password` | `admin/settings/*` |
| `/admin-users` (+ create, edit), super admin only | `admin/admin-users/*` |
| any page without permission (403) | `admin/errors/forbidden` |
| `/settings/appearance` | routed, not linked from the sidebar |
| `/_kit` | component demo, local environment only |

## 3. Roles and access

- **Anonymous reader:** all public pages, comment as guest (moderated), newsletter, contact.
- **Reader** (guard `reader`): account, bookmarks; email verification required to comment or bookmark.
- **Staff** (guard `web`): the CMS, according to their role. Two roles since 2026-12-19 (`docs/chunk51-progress.md`): `super_admin` can do everything and manages accounts at `/admin/admin-users`; `admin` has only its own permission grants (68 of them). The server enforces this; the frontend hides what is not granted (`hooks/use-admin-permissions.ts`). Gate every new CMS action the same way. Each account keeps its own profile, password and appearance settings.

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
- **Brand images:** `public/brand/wordmark.webp` (one flat colour, painted by CSS in `components/brand-wordmark.tsx`; keep its `aspect-[238/55]` in step with the file), `public/brand/mark.png` (square mark: favicon, staff sign-in, CMS sidebar, stuck public nav), `public/favicon.ico` and `public/apple-touch-icon.png`. A logo uploaded in Site settings still shows as a square picture beside the public wordmark.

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

Public pages share `lib/responsive-image.ts` (`srcSet`, `sizes`, width and height from `Media::responsiveImage()`), `lib/request-error.ts` (never show a browser's English network error), `components/public/pagination.tsx`, `hooks/use-date-time.ts` (one date style, from `lib/bangla.ts`) and `lib/csrf.ts` for `fetch` requests.

## 6. Responsive standards

Tailwind default breakpoints: `sm` 640, `md` 768, `lg` 1024, `xl` 1280.

- `lg` switches the public header from menu sheet + fixed bottom bar to the desktop nav.
- `md` hides the mobile sticky ad and switches the CMS sidebar from drawer to column.
- `xl` gives the article form and listing pages their side column.

**Standard for new work:** verify at 360x800, 768x1024, 1024x768, 1440x900 and one landscape phone (667x375). No page-level horizontal scroll, including with a 180-character word with no spaces in headlines and paragraphs (test with mobile emulation: a narrow window or iframe does not zoom out as a phone does), and with all pictures failing to load. Primary touch targets at least 44px high; none below 24x24. Wide tables scroll inside their own container.

## 7. UI/UX and accessibility standards

Target WCAG 2.2 AA.

- Every control has a visible or programmatic label; errors sit next to the field, are linked with `aria-describedby`, set `aria-invalid` and are announced.
- Focus indicator has at least 3:1 contrast. Dialogs trap and restore focus. Menus close on Escape, outside click and navigation.
- One `<main>` per page, sequential headings. Layouts provide `SkipLink` and the `main-content` target (`components/skip-link.tsx`); keep both in new layouts.
- Drawers and menus inside a persistent layout must close on navigation. Build overlays on the Radix dialog, not a hand-made `div`.
- Moving content (breaking bar, notice strip) has **no pause button: owner design decision, 2026-12-17, the norm for this app** (A11Y-03, RX-17). It stops while the pointer or keyboard focus is on it and stays still with `prefers-reduced-motion`. Do not re-raise WCAG 2.2.2 or add a pause control. `docs/backend/ARCHITECTURE.md` (notice strips) still describes a pause control; that text is out of date.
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

### Baseline (checks re-run 2026-12-20 unless dated; page weights from 2026-12-14)

| Check | Result |
|---|---|
| `tsc --noEmit` | pass |
| `vp check` | code passes lint and format; the command fails only on the formatting of files under `docs/` |
| `vp test` | 24 files, 82 tests pass |
| `i18n:check` | pass |
| PHP tests | 270 pass (2026-12-20, private MySQL database, run from the repo with `DB_*` overridden) |
| PHPStan | 0 errors (2026-12-15) |
| Pint | pass (2026-12-17) |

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

### Core Web Vitals (measured 2026-12-15)

Read from the browser (`PerformanceObserver`) on a production build served by PHP's built-in server on the same machine, no SSR, no throttling. They show layout stability and relative cost, **not** what a visitor on a mobile network would see.

| Page | LCP | CLS | TTFB | JavaScript transferred | Images transferred |
|---|---|---|---|---|---|
| Home | 588 ms (the top banner ad) | 0.005 | 112 ms | 612 KB (uncompressed here) | 75 KB |
| Article | 552 ms (the headline) | 0.006 | 200 ms | 628 KB (uncompressed here) | 75 KB |

INP was **not measured**: it needs real clicks and keys, which this browser session could not send. For real numbers use PageSpeed Insights or Lighthouse on the deployed site, with the throttled mobile preset.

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
| RX-13 | Fixed, batch 10 and 11 | Reader profile asked for a media ID. Batch 10 hid the field; batch 11 removed the avatar picture and field from the page altogether (owner decision: avatars are not needed). The backend still sends `avatar_*` props and accepts `avatar_media_id`; both are now unused |
| RX-14 | Fixed, batch 10 | Article breadcrumb repeated the headline; the 404 page offered only the home page |
| CX-01 | Fixed, batch 10 | Solid red delete button on every CMS row. Rows use an outline; the confirming button stays solid |
| CX-02 | Fixed, batch 10 | CMS filters filled a phone screen. All but search fold behind a button below `md` |
| CX-03 | Fixed, batch 10 | Bangla CMS messages showed English digits |
| CX-04 | Fixed, batch 10 | Article editor cover image broke (frontend guard; cause is BE-04) |
| CX-05 | Fixed, batch 10 | Truncated CMS title on phones; two `h1`s on the article view |
| BE-04 | Fixed upstream | The admin article form receives image variants as storage paths, not URLs (`ArticleController`, `$media->variants`). Confirmed in code on 2026-12-15 |
| BE-05 | Accepted | The CMS offers Delete on the system categories (home, latest, breaking). Confirmed in code that it works. Needs an owner decision (suggestion in the summary table) |
| RX-15 | Fixed, batch 11 | `DataTable` shows each row as a card below `md` (title, label and value pairs, actions underneath, a sort bar when sorting is on). Tables from `md` up are unchanged. Checked at 390px: 20 article cards, no sideways scroll |
| RX-16 | Fixed, batch 11 | Image ads take an optional phone picture (`advertisements.mobile_media_id`). `AdSlot` renders a `<picture>` that switches below 640px; with none set, the main picture is shrunk as before. The CMS ad form shows only the fields of the chosen type, each with a plain-language hint, plus a "How to add an ad" box with the size of every spot. Checked in a 390px frame: phone shows the 300x250 picture, desktop keeps the wide one |
| RX-17 | Fixed, batch 12 | Breaking bar: pause button removed, bar is red (`bg-flag`) with white text and runs the full width of the screen. The "ব্রেকিং" label is now white on red. It still stops while the pointer or keyboard focus is on it, and stays still with reduced motion. Removing the pause button was the owner's request; WCAG 2.2.2 (pause, stop, hide) is therefore knowingly only partly met, as with A11Y-03 |
| CX-10 | Added, batch 12 | CMS header has a light/dark toggle next to the language toggle (`components/admin/admin-theme-toggle.tsx`, same storage as the public toggle). Text label from `sm` up, icon only on phones, both with an accessible name |
| NX-01 | Fixed, batch 12 | Clicking a notification in the bell only marked it read and made it vanish. Cause (backend): notifications stored `route()` full addresses and both presenters accepted only paths starting with `/admin/`, so the link was dropped. Also the bell read raw `title` and `message`, which these notifications do not have, so it showed a generic title and no text. Now one `NotificationPresenter` serves the bell and the notifications page, stores relative paths, and reduces old full addresses to their path (anything outside `/admin/` is refused). Browser: the bell shows the translated title and message, clicking opens the article page and clears the badge |
| CX-06 | Fixed, batch 11 | Media upload showed the browser's English "Choose Files / No file chosen" in the Bangla CMS, and kept a stale file name after switching image/video or after uploading. Now a translated button and status text; the file list is cleared properly |
| CX-07 | Fixed, batch 11 | Audit log showed raw PHP class paths (`App\Domains\Media\Models\Gallery`). Now the class name only |
| CX-08 | Fixed, batch 11 | Bangla wording mixed English jargon: 2FA, TOTP, authenticator, `config/ads.php`, "sandbox iframe", "Asia/Dhaka". Rewritten in plain Bangla (the English hint is now "Dhaka time") |
| CX-09 | Fixed, batch 11 | When the network failed, the media picker, the picker's upload and the article search showed the browser's English "Failed to fetch". Now a translated message (`lib/request-error.ts`), and the picker has a Try again button |
| PERF-02 | Fixed, batch 11 | Article cards asked for a 400px picture size that is never generated (sizes are 320, 640, 1024, 1600), so every card downloaded the full original. `Media::responsiveImage()` now gives a `srcset`, real width and height; cards, home sections, the breaking page and the article lead picture use it, and the lead picture has `fetchpriority=high` |

**Testing note:** `jananews_test` is on a shared server and is reset by test runs. For browser checks, run a private `mysqld` in a temporary folder.

### Summary of open findings

| ID | Severity | Area | Finding | Evidence |
|---|---|---|---|---|
| — | — | — | None open from the audit; see "Where we left off" | — |

### Resolved or closed

| ID | Outcome | Change | Verified |
|---|---|---|---|
| BE-04 | Fixed upstream | `ArticleController` sends `variantUrls()` | Code |
| BE-05 | Accepted by owner 2026-12-20 | Protected by the category delete permission | — |
| UX-05 | Fixed 2026-12-20 | Laravel logo and favicon replaced by the owner's files (may still change) | Test copy: header light, dark and 390px, footer, stuck nav, staff sign-in, CMS sidebar; icon files load |
| A11Y-04 | Fixed 2026-12-14 | Darker CMS focus ring; notice and article editors show focus; invalid fields and destructive buttons keep the standard ring | Test copy |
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
| BE-01 | Fixed upstream (`1f0841c`) | `SaveGallery` now sets the draft status when it creates the gallery. `GalleryTest` covers creation | PHP tests; browser 2026-12-15 |
| BE-02 | Fixed upstream (`066eeee`) | `FortifyServiceProvider` sets its own password confirmation check (`Hash::check`). `PasswordConfirmationTest` added | PHP tests; browser 2026-12-15 |
| BE-03 | Fixed upstream (`1f0841c`) | Site settings are written through `SiteSettingValues` and `SiteSetting::setJsonValue`. `SiteSettingsAndAuditTest` added | PHP tests only; the Remove logo button is still not offered |
| 2FA | Added upstream (`fbc475e`) | Two-step verification can be turned on and off from Settings > Security. `TwoFactorControlTest` added | PHP tests; screen checked in a browser 2026-12-15 (not with a real authenticator app) |
| A11Y-03 | **Declined by owner** | No notice strip pause button. WCAG 2.2.2 is knowingly not met | — |

### Details

#### A11Y-04 Weak focus ring in CMS (Fixed 2026-12-14)
- **Was:** `--ring` about 1.5:1 on white before the usual 50% opacity; dark mode also weak. The notice editor had no focus indicator, and `outline-none` on the article editor hid its outline.
- **Now:** `--ring` is `oklch(0.205 0 0)` in light and `oklch(0.87 0 0)` in dark, so the 50% halo is above 3:1 (calculated: about 3.4:1 on white). `--sidebar-ring` is `0.556` and `0.708`. The public site sets its own `--ring` and keeps its green.
- **Checked:** fields, buttons, sidebar, invalid field, both editors, one dark mode field. Destructive buttons, checkboxes, switches and dialog close buttons were not checked one by one.
- **Also found:** the public green ring at 50% is about 2.5:1 (calculated, not changed). Menu items show focus only as a pale background (not changed).

#### BE-01, BE-02, BE-03 (Fixed upstream)
All three were fixed by the colleague (see the resolved table). Checked on 2026-12-15 by reading the commits and running the full PHP suite (209 pass, including new tests for each). Gallery creation, password confirmation and the two-step verification screen were confirmed in a browser later on 2026-12-15. Still to do in a browser: save an empty slogan (BE-03).

#### UX-04 Reader profile picture (Closed 2026-12-15)
Owner decision: avatars are not needed. The profile page no longer shows or asks for a picture. The backend still sends `avatar_media_id` and `avatar_url` and accepts `avatar_media_id`; remove those later if nobody wants them back.

---

## 10. Potential risks and recommendations

### Potential risks (not confirmed)

| ID | Risk | Evidence so far |
|---|---|---|
| RK-01 | Hydration warning on `/account/login`, seen in the dev server only | A production build with SSR showed no warning |
| RK-02 | Closed: the double `createRoot()` is a dev-server effect only (see the note under change history) | Production build showed no warning |
| RK-03 | Closed 2026-12-15 | Cards and the article lead picture now carry real `width` and `height`. Measured CLS on the production build: 0.005 (home) and 0.006 (article) |
| RK-04 | Closed 2026-12-15 | `srcset` and `sizes` added; at a 390px frame the browser picked the 640px file for the home lead and the 1024px file for the article lead, which has `fetchpriority=high` |
| RK-05 | Closed 2026-12-15 | `FlashToaster` now depends on the flash object. Browser: two galleries created in one session toasted the same message twice |
| RK-06 | Not reproduced 2026-12-15 | Simulated typing of 10 characters at 90 ms intervals: the whole word stayed in the box and the list filtered once. Real keyboard typing could not be tried (see testing note) |
| RK-07 | **Confirmed** 2026-12-17 (owner, keyboard test) | Media picker. (1) Next and Previous are `disabled` while a page loads, so the focused button loses focus: no ring, `document.activeElement` falls to the body, and the grid is swapped for a loading line so the dialog jumps to the top. Chrome remembers the position, so Tab still reaches Cancel, but a screen reader loses its place. (2) The upload area (`label` around an `sr-only` file input) shows no focus at all; Enter and Space still open the file chooser. **Fixed 2026-12-17**, re-tested by the owner with a keyboard and checked in headless Chrome: page buttons stay enabled while loading; the current images stay on screen, dimmed and `aria-busy`, until the next page arrives; on reaching the first or last page focus moves to the other page button; the page count is a `role="status"` region; the upload area and each image tile show a focus ring |
| RK-08 | Fixed 2026-12-15, commit `1e4faee` (not yet looked at in a browser) | `analytics/index.tsx` has a visually hidden table (`sr-only`, with caption, date and views per day) after the bars, so screen readers get the numbers. The bars keep `role="img"` |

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
| — | BE-01, BE-02, BE-03 | Backend fixes | **Done upstream** |
| 6 | A11Y-04, UX-05 | **Done** | — |
| 7 | UX-01, UX-02, UX-03, I18N-01, I18N-03 | **Done** | — |
| 8 | UX-04 (CMS), UX-06, I18N-02, A11Y-09, A11Y-11, CQ-01, IM-* | **Done** | — |
| 9 | RX-01 to RX-05 | **Done** | — |
| 10 | RX-06 to RX-14, CX-01 to CX-05 | **Done** | — |
| 11 | RX-13 (finish), RX-15, RX-16, CX-06 to CX-09, PERF-02, RK-03 to RK-05 | **Done** (`86051b7`) | — |
| 12 | RX-17, CX-10, NX-01 | **Done** (`1c9cbcb`) | — |
| 13 | Owner's own testing: sticky public block, breaking bar drag and pause, lightbox, search suggestions, NVDA fixes, CMS media buttons | **Done** (`755b1ba`) | — |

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

Build a copy of the project outside the repository, point its `.env` at a private local MySQL server (never the shared one) with file cache and sessions, and serve it on another port. The full seeder needs geography files that are not in the repository; `CategorySeeder`, `HomepageSectionSeeder` and `SiteSettingSeeder` run on their own.

### Verified in a browser on 2026-12-15

Local test copy, production build, Bangla CMS locale.

- **Staff:** gallery creation (BE-01), password confirmation to Security settings (BE-02), the Security tab with the staff 2FA mode and reader code options, delete with confirmation (gallery), drag and drop (notice strip order saved), image upload, media picking in the article form, editor bold, heading and link dialog, failed-request handling in the media picker.
- **Reader:** login with an emailed code (wrong code shows an error and keeps focus; the right code logs in). Reader code login was switched on in the test database only.
- **Bangla CMS:** every CMS list, form and settings page was scanned for English text; only brand names and data remain.
- **Phone width (390px, 27 CMS pages and 19 public and reader pages) and 768px (16 pages):** no sideways scroll, one `h1` per page.

### Not yet verified

- Registration by emailed code; the resend timer; code expiry.
- Screen reader behaviour, Firefox and Safari, real devices, touch gestures. The Chrome extension drives only Chrome.
- Hover menus: last checked in batch 9.
- Slow networks (only a forced failed request was tried), production SSR.
- Very long names, emails and large numbers (seed data is mostly moderate).
- INP, and Core Web Vitals on a real network.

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
| 2026-12-15 | Q6: keep `FakeDataSeeder.php` and commit it | **Approved** | Owner |
| 2026-12-15 | UX-04, RX-13, Q5: remove the reader avatar | **Approved**, done (batch 11) | Owner |
| 2026-12-15 | RX-15: card layout for CMS tables on phones | **Approved**, done (batch 11) | Owner |
| 2026-12-15 | RX-16: phone picture for ads, with instructions in the CMS | **Approved**, done (batch 11) | Owner |
| 2026-12-15 | RK-03, RK-04, RK-05 ("worth doing") | **Approved**, done (batch 11) | Owner |
| 2026-12-15 | Q1: colleague will add the missing docs | Noted | Owner |
| 2026-12-15 | Audit everything in the frontend, not only the new commits | **Approved**, partly done (see change history) | Owner |
| 2026-12-15 | Batch 12: breaking bar (no pause button, red, full width), CMS theme toggle, notification links | Requested and done | Owner |
| 2026-12-19 | Vite LAN access, homepage alignment, sticky CMS header | Requested, done and committed | Owner |
| 2026-12-19 | Batch 13 (public sticky block, draggable breaking bar, lightbox on all article images, search suggestions, NVDA fixes) | Requested, done and committed | Owner |
| 2026-12-19 | Over-limit query (Q7) | Deferred until a live site exists | Owner |
| 2026-12-19 | Staff 2FA testing | Dropped: the colleague is removing 2FA | Owner |
| 2026-12-19 | Registration by emailed code | To be tested on the live site | Owner |
| 2026-12-20 | UX-05: set up the logo and favicon from the files in the project root; they may change | **Approved**, done | Owner |
| 2026-12-20 | Run the assistant's browser checks and bring this document up to date | **Approved**, done | Owner |
| 2026-12-20 | Fix the search box Escape and the Password and Profile page widths | **Approved**, done | Owner |
| 2026-12-20 | Commit and push the 2026-12-20 work | **Approved**, done | Owner |
| 2026-12-20 | Review the new admin pages and update this document | **Approved**, done | Owner |
| 2026-12-20 | Fix AA-01 to AA-06 | **Approved**, done, committed and pushed | Owner |
| — | AA-07 | With the backend developer | — |
| 2026-12-20 | BE-04 fixed; BE-05 accepted as is (role permission) | **Closed** | Owner |
| 2026-12-20 | Lightbox on static pages; breaking bar only while scrolling down on phones | **Approved**, done, committed and pushed | Owner |
| 2026-12-20 | Logo removal, menu focus, check the Bangla names | **Approved**, done, committed and pushed | Owner |
| 2026-12-20 | Logo colour and a larger file | Later | Owner |

### Open questions

- **Q1** Read 2026-12-17: both files are at `docs/backend/` (not the `docs/` paths that `.github/copilot-instructions.md` names; fixing those paths is still undecided). They add no frontend rule that this file lacks. Differences noted: ARCHITECTURE says forms use "React Hook Form where appropriate" (the code uses Inertia `useForm`/`<Form>`; leave as is); it says notice strips have a pause control (overridden by the owner, see section 7); BUILD_PLAYBOOK asks for a character counter on the notice strip only (it exists).
- **Q7** Implemented 2026-12-17 (`95e2e9e`): shorter limits for 31 fields (list in the change history below), enforced in the Form Requests and the forms, with a count (`42/120`) under each field. `TextField` and `TextareaField` show the counter by themselves whenever `maxLength` is set; other fields use `CharCounter` or `CountedInput` (`components/admin/char-counter.tsx`). The line is always one row tall, so counting does not move the form; screen readers hear the remaining count only from 90% of the limit. Counts use characters (code points), as PHP does. The public comment box has a plain Bangla-digit counter. New fields with a length limit must use these components. Checked in a browser 2026-12-19 and 2026-12-20 (see change history). **Open, deferred by the owner until a live site exists:** run the over-limit query on production data before the first deploy, one `CHAR_LENGTH(column) > limit` check per field in the list below, because a stored value over its new limit blocks saving that record until it is shortened.
- **Q5** Closed 2026-12-15: the field is removed. Avatars are not needed.
- **Q6** Closed 2026-12-15: keep and commit `database/seeders/FakeDataSeeder.php`.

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
| 2026-12-14 | Batch 5 implemented (PERF-01). Batch 4 committed and work consolidated on `main`. |
| 2026-12-14 | Batch 7 implemented. Browser Back protection fixed; BE-01 and UX-06 found. |
| 2026-12-14 | Batch 8 implemented. Fixed a batch 7 wording slip (the article list's category column read "Division"). F-08, BE-02 and BE-03 found. |
| 2026-12-14 | A11Y-04 fixed. Corrected the cover image button, which read "Election" in English, and a test file that failed the translation check. |
| 2026-12-14 | Batch 9 implemented. RX-06 to RX-10 recorded from a visual pass with sample content. |
| 2026-12-14 | Batch 10 implemented after a sweep of public, reader and CMS pages at desktop and phone size, public pages also in dark mode. |
| 2026-12-15 | Batch 11 implemented after a browser audit with the extension: see RX-13, RX-15, RX-16, CX-06 to CX-09, PERF-02, RK-03 to RK-06. New migration `2026_12_15_000002_add_mobile_media_to_advertisements_table`, ad cache key bumped to `v2`, four new PHP tests, three new Vitest tests. The "198 files changed since the audit commit" are mostly this audit's own batches; the colleague's own frontend work (editor toolbar, media validation, site settings and 2FA, reader code login, galleries and contributors) was checked page by page. |
| 2026-12-17 | RK-07 confirmed by the owner's keyboard test and fixed in `media-picker.tsx`; the owner re-tested the fix. (Tailwind 4 note: `outline-none` plus `outline-2` draws nothing; add `outline-solid`.) UX-05 stays deferred until the owner supplies the files. `tsc`, `vp check` on the file, 57 Vitest tests and `i18n:check` pass. |
| 2026-12-17 | Stale status corrected: batches 11 and 12 and RK-08 are committed and pushed; `/docs` is tracked; the two spec files are under `docs/backend/`; staff management screens were removed upstream. Colleague's commits `49a40e3` (temporary SQLite for local development; migrations guard MySQL-only indexes and constraints) and `ae48b5c` (`FakeDataSeeder` uses a Windows font for fake images) noted; neither touches frontend code. Checks not re-run. |
| 2026-12-17 | Field limits (Q7). Backend (`Form Requests`, `SlugController`) and forms now use: article title 120, subtitle 160, summary 300, image caption 300, image credit 100, meta title 70, meta description 160, category and tag name 40, contributor name and designation 80, breaking headline 120, gallery and video title 120, gallery and video description 1000, gallery item caption 300, video caption 300, media alt text 200, media caption 500, media and video credit 100, homepage section name 60, comment 1500, correction note 1000, correction texts 2000, site name 60, tagline 120, address 250, phone 30, default meta description 160, static page title 100. Added the same day after the owner spotted the category description: category description 300, contributor bio 600, homepage section description 200, staff profile bio 500 (these four had no limit at all). `FakeDataSeeder` caps headlines at 120 (the four local titles over 135 were shortened). New `tests/Feature/FieldLimitsTest.php` (14 tests). Checks: `tsc`, 57 Vitest, `i18n:check`, `vp check` (code), Pint pass. PHP suite on in-memory SQLite: 221 of 229 pass; the 8 failures (MySQL fulltext, time zone, sitemap, audit filter) also fail without these changes, so a MySQL run is still needed. |
| 2026-12-17 | Owner confirmed no pause buttons on moving content is the app's norm (section 7). Checks re-run on the working tree: `tsc` pass, 57 Vitest tests pass, `i18n:check` pass, `vp check` passes for code (only the nine `docs/` files are flagged unformatted). PHP tests not re-run. Q1 read; Q7 (field limits and counters) recorded. `package-lock.json` has 19 uncommitted deletions of `"dev": true` on optional platform packages: npm noise, no dependency changed. |
| 2026-12-19 | Environment set up (private MySQL on 127.0.0.1:3399, test copy served on 127.0.0.1:8123, seeded). PHP suite run on MySQL from the repo with `DB_*` overridden to the private server: 235 of 235 pass (the 8 SQLite failures were SQLite artifacts). Q7 checked in the browser, Bangla and English CMS: counters present on the category, article, contributor and gallery forms with the documented limits; counter, 90% announcement and red over-limit state work; no layout shift; contributor form at 390px has no sideways scroll. Later the same day: video, site settings, staff profile, homepage section and the public comment box also checked (counters and limits correct). Not yet looked at: the media edit dialog and the static page title. Fixes from the check: the homepage section slug had no limit or counter (now 191, matching the Form Request), which left name and slug rows unaligned; `md:col-span-2` on `TextareaField` landed on the textarea inside the field, which pushed the counter to the middle (the span now sits on a wrapper `div`; a `className` on `TextField` or `TextareaField` styles the control, not the field); the CMS header is now sticky (`admin-layout.tsx`). |
| 2026-12-19 | Owner's own testing, batch 13. Public: the masthead, category nav, breaking bar and notice strip are one sticky block (`public-layout.tsx`; below `lg` the masthead stays, from `lg` the block slides up by the masthead's height, `--masthead-h`, so the nav with the logo, the breaking bar and the notice strip stay). Breaking bar can be dragged (the hook already supported it; the bar was not wired). A drag may now start on a link and begins only after 5px of movement, so plain clicks still open links. Keyboard focus pauses the bars, a mouse click does not (the bars stayed paused after a click until the next click elsewhere). Image lightbox: `components/public/image-lightbox.tsx` is used by the gallery page and by `LightboxScope` on articles (lead image and body images, `lightboxImageProps`); static pages and card thumbnails are not covered. Search suggestions: `GET /search/suggestions` (`SearchSuggestionController`, new backend file, reuses `ArticleSearch`, 6 headlines, throttle 120/min) and `components/public/header-search.tsx` (combobox, 200ms delay, arrows, Escape). CMS: attached media buttons wrap on narrow screens. Accessibility: `InputError` re-adds its alert after every failed submit (an unchanged message was not announced again); the character counter speaks 600ms after typing pauses. NVDA and real devices not tested here. Dev server reachable from the LAN (`vite.config.ts`, `SERVER_HOST`). |
| 2026-12-20 | UX-05 implemented: brand images in `public/brand/`, new `components/brand-wordmark.tsx`, `favicon.svg` removed, both Blade templates updated. The wordmark file is white, so it is painted green on light backgrounds. `tsc`, 60 Vitest, `i18n:check`, lint and format on code pass; PHP tests not re-run (no routes, props or Form Requests changed). Browser pass on a test copy: batch 13 (stuck header on desktop and 390px, search suggestions with arrow keys and Escape, breaking bar hold and drag, article lightbox on both sizes with arrows, Escape and focus return), Q7 counters in the media edit dialog and static page title, staff Password page. The lightbox and drag were not tried with touch. Two findings recorded and then fixed the same day (next row). |
| 2026-12-20 | Header search Escape and Password and Profile page widths fixed (`header-search.tsx`, `password.tsx`, `profile.tsx`). Checked in the browser; `tsc`, 60 Vitest, `i18n:check`, lint and format on code pass. No component test for the key press: the project has no DOM testing library. |
| 2026-12-20 | Wordmark invisible on the dev server, reported by the owner: the CSS is served from Vite's address, so `url(/brand/wordmark.webp)` returned 404. The address is now an inline style in `brand-wordmark.tsx`; checked on the running dev server. Files in `public/` must not be referenced from the stylesheet. The first check used only a production build: check asset changes on the dev server too. |
| 2026-12-20 | Owner: on a phone, `/latest` showed very wide bottom ads and blank space on the right. Cause of that symptom: any text wider than the screen makes a phone zoom out, and the fixed ad and bottom bar stretch with it. Reproduced on `/search` (test article with a very long word); `/latest` itself measured clean in Chrome mobile emulation and narrow Firefox, so the owner's exact case is not confirmed. A stress test showed most public pages had the weakness. Fix: `overflow-wrap: anywhere` for text inside `main` on the public site (`app.css`) and in search suggestions. Re-tested: stress test at 320 and 390px, real pages at 320, 390, 768, 1280px. Not tested on iOS Safari or a real phone. **This did not fix the owner's case (next row).** |
| 2026-12-20 | Owner's phone screenshot: `/latest` still wide. Cause: pictures did not load on the phone (media URLs come from `APP_URL=http://localhost:8000`), and a failed ad picture keeps its full width (970px), stretching the page. Reproduced by blocking `/media/*` in mobile emulation (986px layout on `/latest` and category pages). Fix: `[contain:inline-size]` on the in-page ad slot (`ad-slot.tsx`). Re-tested with pictures blocked (320, 390, 768px) and loading (390, 1280, 1440px). For phone testing, `APP_URL` in the local `.env` must be the LAN address (the owner changed it). Committed as `55c8c83`; the owner confirmed the fix on the phone. |
| 2026-12-20 | Colleague's update reviewed in a browser (roles and permissions, admin accounts, chunked uploads, reworked CMS pages): every CMS page at 390 and 1440px in English as a super admin, at 390px in Bangla, and at 1440px as a view-only admin; form errors, leaving a half-filled form, dark mode on the account form, image upload including the resumable path and the size limit. Not looked at: video upload, interrupted and resumed uploads, account deactivation, deletion and password reset, tablet width. Findings AA-01 to AA-07 in "Where we left off". |
| 2026-12-20 | AA-01 to AA-06 fixed. Checked in a browser: the warning appears for typed account or password input, not after save, create or password reset, nor on an untouched form; account list cards at 390px; view-only Advertising has no create forms. `tsc`, 82 Vitest, `i18n:check`, lint and format on code pass; PHP tests not re-run (no PHP changed). |
| 2026-12-20 | Static pages wrapped in `LightboxScope`; phone header shows only the breaking bar while scrolling down and returns on scrolling up; "Remove logo" button; menu focus outline (`app.css`). Checked in a browser (390x780, 740x360, 1440x800; logo choose, remove, save, reload; user menu by keyboard; About page picture). `tsc`, 82 Vitest, `i18n:check`, lint and format on code pass. Not tried on a real phone. |
| 2026-12-15 | Batch 12 implemented: RX-17, CX-10, NX-01. `vp check` now also lists the colleague's `docs/backend` files and this file as unformatted, because `/docs` is no longer git-ignored; code files pass. |
| 2026-12-15 | Colleague's commits `1f0841c`, `066eeee`, `fbc475e` reviewed: BE-01, BE-02, BE-03 fixed, two-step verification toggle added. All checks re-run (PHP 209, Vitest 50). Q6 decided. No browser check (extension not connected). |

### Dev server note

After `app.tsx` is edited, the running Vite dev server can load it twice (`app.tsx` and `app.tsx?t=...`), which starts two copies of the app: duplicate toasts and stuck navigation. Restart `composer dev` before judging behaviour; a production build does not do this (this explains RK-02).

