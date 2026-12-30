# Progress

## Chunk 55 — Admin login redesign

- Replaced the page-wide background and heavy dark overlay with a responsive split-screen admin auth shell.
- The desktop photo is limited to its source dimensions and uses `object-position: 30% 70%`. Only a soft gradient over the bottom 40% supports the translated white brand caption.
- Small screens omit the photo source and use the compact logo strip. The shared shell is used by login, forgot-password, reset-password, and email-verification pages.
- Updated auth forms with clearer labels, 44px controls and buttons, visible field-error icons, loading states, and a bordered server-error alert. Login fields and Fortify submission flow remain unchanged.
- Added translated auth-shell copy in English and Bangla; kept the existing locale PATCH action and Wayfinder links.
- Image: `public/Gemini_Generated_Image_d0da5d43ba130c6e copy.jpg.jpeg`, JPEG, 1344×756 pixels, 346,442 bytes. It is below 1600px wide; no upscaled or altered copy was created. Browser checks at 1366×768, 1920×1080, 2560×1440, and 390×844 showed no horizontal overflow. The photo does not load at phone width, and the auth form remains visible when the desktop image request fails.
- Added frontend tests for English/Bangla auth rendering, locale PATCH behavior, login field names, field errors, processing state, and the photo-independent auth shell.

**Validation:** `composer lint`, `composer types:check`, and `php artisan test` pass (273 tests, 2,625 assertions). `npm run types:check`, `npm run test` (88 tests), `npm run i18n:check`, and `npm run build:ssr` pass. The auth page was checked in a browser at 1366×768, 1920×1080, 2560×1440, and 390×844, in light and dark themes; the photo request was blocked once to verify that the form remains usable. `npm run check` is blocked by pre-existing Markdown formatting findings in seven unrelated docs: `docs/backend/chunk43-audit.md`, `docs/backend/chunk44-audit.md`, `docs/backend/posting-workflow-audit.md`, `docs/backend/search-quality.md`, `docs/backend/staff-management-audit.md`, `docs/frontend/FRONTEND.md`, and `docs/remove-2fa-audit.md`. Changed auth source and the new progress entry pass targeted formatting/lint checks. No unrelated docs were reformatted.

The guest login language control still sends `PATCH /admin/locale`; the existing route redirects unauthenticated requests back to `/admin/login`. This backend route behavior was left unchanged as required.

## Chunk 56 — CMS-controlled login background with device previews

- Added typed appearance defaults for `appearance.login_background_media_id` (JSON `null`) and focal coordinates (30% X, 70% Y), with the same defaults in the fresh-install seeder. No migration was needed.
- Added `LoginBackgroundResolver` for all four guest admin auth pages and the settings preview. It returns only the resolved URL, existing WebP variant URLs/srcset, dimensions, focal coordinates, and default indicator; missing, deleted, non-image, or unavailable files fall back to the bundled 1344×756 JPEG.
- Invalidated the short-lived resolver cache on settings saves and media model changes. The selected login image is protected by the media deletion check.
- Extracted the shared split/stacked `LoginShell`; real pages choose the variant through `matchMedia`, and settings previews force it. The preview stages retain their 1920×1080, 1366×768, and 390×844 dimensions and use `ResizeObserver` to apply a fit-to-width scale without changing the layout breakpoint.
- Added the Settings → Login page editor with the existing image-only media picker/uploader, size warning, keyboard/pointer focal control, presets/reset, device tabs, dirty-state guard, save/discard, and translated English/Bangla copy.
- Routed save feedback through the existing admin flash toast and localized updated/unchanged server messages in English and Bangla.
- Added backend tests for save/rounding/audit, exact guest prop keys, validation, JSON-null clearing, fallback, resolver invalidation, permission enforcement, and media deletion protection. Added frontend tests for focal math, preview scaling, size warnings, settings payload/dirty behavior, image-only picker, and both auth-shell variants.

**Validation:** `composer lint`, `composer types:check`, `php artisan test` (279 tests, 2,684 assertions), `npm run types:check`, `npm run test` (98 tests), `npm run i18n:check`, and `npm run build:ssr` pass. Changed frontend files pass the scoped Vite+ check. `phpunit.xml` points to the dedicated MySQL test database `jananews_test`; no developer-database migration was run. `npm run check` remains blocked only by the same seven pre-existing Markdown formatting findings listed under Chunk 55. A guest-browser smoke check confirmed the split layout and 30% 70% focal position at 1366×768, 1920×1080, and 2560×1440, no image at 390×844, no horizontal overflow, and the locale control sends `PATCH /admin/locale`.

**Manual follow-up:** The CMS editor requires an authorized staff session, so media selection/upload, pin dragging, save/remove, dark-mode previews, and deletion refusal still need the requested Settings → Login page checklist in a signed-in browser.

## 2026-12-26 — Manual-testing session handoff

- Saved the 360×800 phone-portrait result as passed: 39 of 515 detailed manual
  checks are complete, with item 1.3.2 next.
- Recorded live email as blocked until SMTP/live-inbox testing is available.
- Added explicit future-session startup instructions to `Antigravity.md` and the
  frontend testing documents:
    - offer manual testing, development/fixes, a separate task, or status review;
    - do not choose or start a mode silently;
    - never run automated browser/unit suites unsolicited during manual testing;
    - guide exactly one next manual item with complete URLs, controls, evidence and
      Pass/Fail/Blocked conditions.
