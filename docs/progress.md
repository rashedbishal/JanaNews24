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
