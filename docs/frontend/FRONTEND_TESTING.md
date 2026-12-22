# JanaNews24 Frontend Manual Testing Checklist

Use this document to complete a full manual frontend pass before deployment. Check each item only after testing it in a browser. Record the browser, device or viewport, test account, date and any failure in the notes column or in the issue tracker.

This checklist covers the public portal, reader accounts, staff authentication, the CMS, responsive behavior, accessibility, media failures, performance and deployment readiness.

## 1. Test preparation

### Environment

- [ ] Confirm the test copy is private and is not using the shared production database.
- [ ] Run `php artisan migrate` on the private test database.
- [ ] Confirm `storage/app/private` exists and is writable.
- [ ] Confirm the media disk and `/media` storage link work.
- [ ] Confirm the database contains seeded public content, images, galleries, videos, staff accounts, permissions and reader accounts.
- [ ] Confirm the test application is reachable from the test device using the LAN `APP_URL`.
- [ ] Confirm `APP_URL` is not `localhost` when testing from another device.
- [ ] Start the application with `composer dev`.
- [ ] Restart `composer dev` after changing `resources/js/app.tsx` or another entrypoint.
- [ ] Confirm the Vite dev server, hot reload and CSS load without CSP errors.
- [ ] Confirm the Laravel queue worker is running when testing notifications, view tracking or uploads.
- [ ] Confirm the Laravel scheduler is running when testing publishing, notice strips, notifications, analytics cleanup or upload cleanup.
- [ ] Record the test copy URL, commit, database name and test date.

### Required accounts

- [ ] Anonymous browser with no existing cookies.
- [ ] Verified reader account.
- [ ] Unverified reader account.
- [ ] Active `super_admin` account.
- [ ] Active `admin` account with broad grants.
- [ ] View-only `admin` account.
- [ ] Admin account with no module grants.
- [ ] Admin account with `create` or `edit` but no `view` grant, for AA-07.
- [ ] Deactivated staff account.
- [ ] Test email inbox for registration and verification flows.

### Required viewport matrix

Test the important pages at each viewport. Use a real phone for at least one portrait and one landscape pass; browser emulation alone is not sufficient for final sign-off.

| Label | Viewport/device |
| --- | --- |
| Phone portrait | 360×800 |
| Phone large | 390×844 |
| Phone landscape | 667×375 |
| Tablet portrait | 768×1024 |
| Tablet/desktop boundary | 1024×768 |
| Laptop | 1366×768 |
| Desktop | 1440×900 |
| Large desktop | 1920×1080 |

### Browser matrix

- [ ] Chromium/Chrome desktop.
- [ ] Firefox desktop.
- [ ] Safari desktop or iOS Safari.
- [ ] Android Chrome on a real phone.
- [ ] iOS Safari on a real phone.
- [ ] NVDA with Firefox or Chrome on Windows.
- [ ] Keyboard-only pass without a mouse.
- [ ] Browser zoom at 80%, 100%, 125%, 150% and 200% on key pages.

## 2. Global checks

Run these checks on every major page type, not only the home page.

- [ ] Page title is present and appropriate.
- [ ] No console errors occur during initial load or navigation.
- [ ] No failed critical network requests occur.
- [ ] No unexpected browser-native English error is shown to users.
- [ ] Flash success and error messages appear once and disappear appropriately.
- [ ] Loading indicators appear for slow requests.
- [ ] Empty states are understandable and have an appropriate next action.
- [ ] Validation errors appear next to the relevant control.
- [ ] Failed submissions preserve user-entered values where appropriate.
- [ ] Dialogs close with Close, Escape and outside click where expected.
- [ ] Dialog focus moves inside when opened and returns to the trigger when closed.
- [ ] Menus close on Escape, outside click and navigation.
- [ ] Back and forward navigation do not leave stale drawers, menus or dialogs open.
- [ ] Browser Back does not lose a dirty form without a warning.
- [ ] Skip link appears and moves focus to the page main content.
- [ ] There is one meaningful `<main>` per page.
- [ ] Heading levels are sequential and meaningful.
- [ ] All controls have visible or programmatic labels.
- [ ] Keyboard focus is always visible and has sufficient contrast.
- [ ] Touch targets are at least 44px where practical.
- [ ] There is no page-level horizontal scrolling.
- [ ] Long unbroken text does not zoom out or stretch the page.
- [ ] All important images have dimensions or a stable aspect-ratio box.
- [ ] Images below the fold load lazily where appropriate.
- [ ] Dark mode remains readable and does not lose borders, focus rings or errors.

## 3. Public site

### 3.1 Home page `/`

- [ ] Anonymous user can load the page.
- [ ] Header, logo, category navigation and search are visible.
- [ ] Lead story appears above the first fold as intended.
- [ ] Lead image loads with the correct crop and dimensions.
- [ ] Latest/category/article cards show correct title, category, date and image.
- [ ] Breaking bar loads, moves correctly and does not create a horizontal scrollbar.
- [ ] Notice strip loads only when active and uses the correct styling.
- [ ] Breaking bar pauses on keyboard focus and pointer hover where designed.
- [ ] Breaking bar respects `prefers-reduced-motion`.
- [ ] Breaking bar can be dragged on touch without opening a headline accidentally.
- [ ] Tapping/clicking a breaking headline opens the correct article.
- [ ] Desktop header/navigation behaves correctly at `lg`.
- [ ] Phone header and bottom navigation behave correctly while scrolling down and up.
- [ ] Sticky ads do not cover content, forms or navigation.
- [ ] Ads reserve the correct space on desktop and phone.
- [ ] Home page remains usable when all media requests fail.
- [ ] Home page remains usable with a very long headline or paragraph word.
- [ ] Footer links work.
- [ ] Light and dark public themes are readable.

### 3.2 Article `/news/{id}/{slug?}`

- [ ] Published article opens by ID and slug.
- [ ] Article headline, category, author, date and reading information are correct.
- [ ] Article body renders paragraphs, headings, lists, links, quotes and images safely.
- [ ] Lead image is eager/high priority and has no layout jump.
- [ ] Body images have dimensions and load correctly.
- [ ] Tapping/clicking a body or lead image opens the lightbox.
- [ ] Lightbox supports next/previous, swipe, Escape, close button and focus return.
- [ ] Related articles sidebar becomes sticky only at the intended width.
- [ ] Article share/copy controls work and show feedback.
- [ ] Bookmarks work for a verified reader.
- [ ] Guest comment form works when comments are enabled.
- [ ] Comment validation and character limit work.
- [ ] Comment submission shows the correct success/error flash.
- [ ] Moderation state is not exposed to the public.
- [ ] Archived, scheduled or missing articles do not appear publicly.
- [ ] Invalid article URL shows the correct error page.
- [ ] Article remains readable at 200% browser zoom.

### 3.3 Listings and categories

Test `/category/{slug}`, `/latest`, `/tag/{slug}`, `/division/{slug}`, `/district/{slug}`, `/contributor/{slug}`.

- [ ] Each listing loads with the correct title and filter context.
- [ ] Cards have correct image, headline, metadata and links.
- [ ] Pagination works at first, middle and last page.
- [ ] Pagination preserves the current listing context.
- [ ] Empty listing state is clear.
- [ ] Invalid slugs show the correct not-found behavior.
- [ ] Category navigation and submenus work with mouse, touch and keyboard.
- [ ] No horizontal overflow appears at phone widths.
- [ ] Failed card images preserve card layout and do not stretch the page.

### 3.4 Search `/search`

- [ ] Search form has a visible label or accessible name.
- [ ] Search with Bangla text returns relevant results.
- [ ] Search with English text behaves correctly.
- [ ] Empty search is handled appropriately.
- [ ] No-results state is clear.
- [ ] Search suggestions appear after typing.
- [ ] Suggestions debounce correctly and do not spam requests.
- [ ] Arrow keys move through suggestions.
- [ ] Enter opens the selected suggestion.
- [ ] Escape closes suggestions without unexpected navigation.
- [ ] Clicking a suggestion opens the correct article.
- [ ] Search remains usable at phone widths and 200% zoom.
- [ ] Search works when the suggestion endpoint fails.

### 3.5 Breaking news `/breaking`

- [ ] Breaking page loads current items in the intended order.
- [ ] Dates and Bangla numerals are correct.
- [ ] Empty state is clear.
- [ ] Pagination or loading behavior works if present.
- [ ] Headline links open the correct article.

### 3.6 Photos and galleries

Test `/photos` and `/gallery/{id}/{slug?}`.

- [ ] Gallery list loads with correct cover images, titles and counts.
- [ ] Gallery detail loads all items in the correct order.
- [ ] Gallery pagination or lazy loading works.
- [ ] Gallery images have stable dimensions.
- [ ] Gallery lightbox opens, closes, swipes and supports keyboard controls.
- [ ] Captions, credits and alt text are displayed appropriately.
- [ ] Missing or failed gallery images do not break the layout.
- [ ] Empty galleries have a clear state.

### 3.7 Video `/video`

- [ ] Video list loads with thumbnails, titles, category and date.
- [ ] External videos open the correct destination/player.
- [ ] Missing or invalid video thumbnails do not stretch the page.
- [ ] Empty video state is clear.
- [ ] Video layout works on phone, tablet and desktop.

### 3.8 Static pages

Test `/about`, `/contact`, `/privacy-policy`, `/editorial-policy` and `/pages/{page}`.

- [ ] Static page title and rich text render safely.
- [ ] Static-page images have dimensions and correct alt behavior.
- [ ] Static-page images open in the lightbox where designed.
- [ ] Contact details and social links are correct.
- [ ] Contact form appears only when configured.
- [ ] Contact form validation, honeypot and rate limiting behave correctly.
- [ ] Contact success and error messages are understandable.
- [ ] Missing static page shows the correct not-found behavior.
- [ ] Rich text cannot inject unsafe HTML or scripts.

### 3.9 Public error and utility routes

- [ ] `/404` or an invalid URL shows the custom 404 page.
- [ ] 500 error page has useful recovery navigation.
- [ ] Error pages do not contain nested layouts or broken assets.
- [ ] `/robots.txt` is valid and contains the expected sitemap/disallows.
- [ ] `/sitemap.xml` loads and links to valid sitemap files.
- [ ] `/rss` loads valid XML.
- [ ] Newsletter confirmation and unsubscribe flows show understandable results.
- [ ] Public pages do not download CMS-only JavaScript in the browser network panel.

## 4. Reader accounts

### 4.1 Reader authentication

Test `/account/login`, `/account/register`, `/account/forgot-password`, `/account/reset-password` and `/account/verify-email`.

- [ ] Reader can register with valid data.
- [ ] Duplicate email/phone errors are clear.
- [ ] Invalid email, password and required-field errors are announced.
- [ ] Registration by emailed code works on the live/test mail system.
- [ ] Unverified reader is sent to verification when required.
- [ ] Verification succeeds with a valid code/link.
- [ ] Expired or invalid verification is handled clearly.
- [ ] Reader can request a password reset.
- [ ] Invalid or expired reset token is handled clearly.
- [ ] Reader can set a valid new password.
- [ ] Password rules and errors are understandable.
- [ ] Reader login works with valid credentials.
- [ ] Wrong-password errors are announced on every repeated submission.
- [ ] Logout clears the authenticated reader state.
- [ ] Auth pages work in light and dark mode.

### 4.2 Reader profile `/account`

- [ ] Verified reader can open the profile.
- [ ] Reader can edit allowed profile fields.
- [ ] Validation errors are linked to fields.
- [ ] Dirty profile form warns before navigation.
- [ ] Successful save shows one success message.
- [ ] Failed save preserves entered data.
- [ ] Profile works at phone width without horizontal scroll.
- [ ] Unused avatar controls are absent from the UI.

### 4.3 Bookmarks `/account/bookmarks`

- [ ] Verified reader can bookmark an article.
- [ ] Bookmark button state updates immediately and after reload.
- [ ] Reader can remove a bookmark.
- [ ] Bookmarks list opens the correct articles.
- [ ] Empty bookmarks state is clear.
- [ ] Guest and unverified reader receive the correct restriction.
- [ ] Bookmark requests handle network failure without corrupting state.

## 5. Staff authentication

Test `/admin/login`, `/admin/forgot-password`, `/admin/reset-password` and `/admin/verify-email`.

- [ ] Login page renders the split image/card layout on desktop and laptop.
- [ ] Login page uses the stacked layout on smaller screens.
- [ ] Login background covers the entire image panel at normal and browser zoom levels.
- [ ] Uploaded login background appears in the real login page.
- [ ] Focal position and zoom saved in Site settings appear after login-page reload.
- [ ] Staff login works with valid credentials.
- [ ] Wrong-password error is visible and announced every time.
- [ ] Repeated login errors do not create duplicate or stale announcements.
- [ ] Inactive staff cannot log in.
- [ ] Password reset request and completion work.
- [ ] Invalid reset token is handled clearly.
- [ ] Email verification behavior is correct if enabled.
- [ ] Login page language toggle works.
- [ ] Login page works at 80%, 100%, 125%, 150% and 200% browser zoom.
- [ ] Login page has no horizontal scrolling at supported widths.
- [ ] Failed background image falls back to the bundled image.
- [ ] Failed background and fallback do not leave blank image space.

## 6. CMS shell and permissions

### 6.1 Shell/navigation

- [ ] Super admin can open the dashboard.
- [ ] Admin with grants sees only allowed modules in the sidebar.
- [ ] Admin without grants is limited to permitted account/dashboard areas.
- [ ] View-only admin sees pages but not create/edit/delete actions.
- [ ] Sidebar active state remains correct on index, create, edit and show pages.
- [ ] Mobile sidebar drawer opens and closes correctly.
- [ ] Sidebar closes after navigation on mobile.
- [ ] Skip link reaches main content.
- [ ] CMS header is sticky without covering page content.
- [ ] Theme toggle works in light and dark mode.
- [ ] Locale toggle works across every CMS page.
- [ ] English CMS uses sentence case and consistent terms.
- [ ] Bangla CMS values and messages are readable.
- [ ] Unauthorized route returns the designed 403 page.
- [ ] 403 page has no nested `<main>` and offers useful navigation.
- [ ] Admin pages remain usable at 390px and 1440px.
- [ ] Wide tables scroll inside their own container only.
- [ ] Every editing page warns before losing dirty input.

### 6.2 Dashboard `/admin`

- [ ] Dashboard loads without console errors.
- [ ] Summary cards show correct values or clear empty states.
- [ ] Dashboard links open the correct modules.
- [ ] Notification items open the correct destination.
- [ ] Dashboard works for super admin, broad admin and no-grant admin.
- [ ] Dashboard is readable on phone and tablet widths.

## 7. CMS content modules

### 7.1 Articles `/admin/articles`

- [ ] Article list loads with sorting, filtering and pagination.
- [ ] Article table becomes usable cards on phone widths.
- [ ] Search/filter reset works.
- [ ] Empty and loading states are correct.
- [ ] Create form opens and all fields have labels.
- [ ] Article title, subtitle, summary, caption, credit and SEO limits work.
- [ ] Character counters show the correct remaining count.
- [ ] Counter announcement occurs near the limit without layout shift.
- [ ] Cover image picker opens, selects, replaces and removes images.
- [ ] Cover image failed-load retry works.
- [ ] Attached media controls wrap on narrow screens.
- [ ] TipTap editor supports required formatting and safe links.
- [ ] Slug generation/transliteration works and can be edited where allowed.
- [ ] Category, tag and contributor selectors work.
- [ ] Save validation errors appear beside controls and are announced.
- [ ] Dirty form navigation warning works.
- [ ] Direct posting works for authorized staff.
- [ ] Scheduling works with correct timezone display.
- [ ] Publishing and archiving work with correct confirmation behavior.
- [ ] Edit form loads all current data.
- [ ] Show page displays article content correctly.
- [ ] Delete/destructive actions require confirmation.
- [ ] Article list and form work in English and Bangla CMS locales.

### 7.2 Categories and tags

Test `/admin/categories` and `/admin/tags`.

- [ ] Category list loads with correct system categories.
- [ ] Create category validates name, slug and description limits.
- [ ] Edit category saves changes.
- [ ] Tag list loads and supports its available actions.
- [ ] Duplicate names/slugs show useful errors.
- [ ] Destructive category actions show a confirmation dialog.
- [ ] System category behavior matches the accepted permission decision.
- [ ] Empty and loading states work.

### 7.3 Contributors `/admin/contributors`

- [ ] Contributor list loads with sorting/pagination.
- [ ] Create contributor validates name, designation and bio limits.
- [ ] Edit contributor preserves existing data.
- [ ] Contributor image selection works if available.
- [ ] Delete/disable behavior uses confirmation.
- [ ] Contributor public link opens the correct listing.
- [ ] Phone layout has no sideways scroll.

### 7.4 Media `/admin/media`

- [ ] Media list loads with filters and pagination.
- [ ] Image upload works with valid JPG, PNG and WebP.
- [ ] Invalid MIME type is rejected clearly.
- [ ] Image size limit is enforced and explained.
- [ ] Image is sanitized/processed and variants are available.
- [ ] Image edit dialog opens and saves alt text, caption and credit.
- [ ] Media character limits and counters work.
- [ ] Failed upload shows an actionable error.
- [ ] Failed image load shows a retry or fallback state.
- [ ] Delete requires confirmation.
- [ ] A media file used by a login background cannot be deleted until cleared.
- [ ] Video upload works with valid MP4/WebM.
- [ ] Invalid video and oversized video are rejected clearly.
- [ ] Video appears in the list after upload.
- [ ] Interrupted upload can resume after reloading the same tab and selecting the same file.
- [ ] Expired/failed resumable sessions are cleaned by the scheduler.

### 7.5 Galleries `/admin/galleries`

- [ ] Gallery list loads and paginates.
- [ ] Create gallery validates title and description limits.
- [ ] Gallery item picker can add, remove and reorder items.
- [ ] Item captions and credits save correctly.
- [ ] Edit gallery preserves item order.
- [ ] Gallery preview opens the correct public gallery.
- [ ] Delete requires confirmation.

### 7.6 External videos `/admin/external-videos`

- [ ] External video URL validation works.
- [ ] Resolve/loading state is clear.
- [ ] Valid provider URL resolves title/thumbnail where supported.
- [ ] Invalid or unsupported provider shows an understandable error.
- [ ] Save/edit/delete actions respect permissions and confirmation.

## 8. CMS curation modules

### 8.1 Homepage `/admin/homepage`

- [ ] Homepage sections load in the correct order.
- [ ] Sections can be created/edited only with permission.
- [ ] Section name, slug and description limits/counters work.
- [ ] Drag/reorder works with mouse, keyboard and touch where supported.
- [ ] Changes save and appear on the public home page.
- [ ] Empty sections and missing articles are handled clearly.
- [ ] Dirty changes warn before navigation.

### 8.2 Breaking news `/admin/breaking-news`

- [ ] Breaking-news list loads active and inactive items.
- [ ] Create/edit validates headline limits.
- [ ] Publish/activate/deactivate behavior is correct.
- [ ] Public breaking page/bar updates after saving.
- [ ] Destructive actions require confirmation.

### 8.3 Notice strips `/admin/notice-strips`

- [ ] Notice list loads scheduled/current/expired strips.
- [ ] Create/edit validates content and schedule.
- [ ] Active notice appears publicly at the expected time.
- [ ] Expired notice disappears.
- [ ] Moving strip respects reduced motion and focus/hover behavior.
- [ ] No pause button is added; this is an owner decision for this application.

## 9. CMS engagement and revenue

### 9.1 Comments `/admin/comments`

- [ ] Comment list filters by pending, approved, rejected, spam and hidden.
- [ ] Moderator can approve, reject, hide and mark spam according to permission.
- [ ] Destructive/status actions require the correct confirmation.
- [ ] Comment body and author data are displayed safely.
- [ ] Public article reflects moderation status after refresh.
- [ ] Empty and loading states work.

### 9.2 Newsletter `/admin/newsletter`

- [ ] Subscriber list loads and paginates.
- [ ] Search/filter works if present.
- [ ] Export or unsubscribe actions work if present.
- [ ] Invalid or duplicate subscriber states are clear.
- [ ] Newsletter confirmation/unsubscribe public links work.

### 9.3 Analytics `/admin/analytics`

- [ ] Analytics page loads with no console errors.
- [ ] Date/range filters work.
- [ ] Empty analytics state is clear.
- [ ] Views and dates are formatted correctly for Asia/Dhaka.
- [ ] Table is keyboard navigable.
- [ ] Screen reader can identify the table, headers, rows and values.
- [ ] Analytics remains usable on phone and tablet widths.
- [ ] Slow loading state does not shift the page excessively.

### 9.4 Advertising `/admin/advertising`

- [ ] Advertisement list loads with status and placement.
- [ ] Authorized user sees create forms and the how-to note.
- [ ] View-only user does not see create forms/actions.
- [ ] Image and mobile image uploads work.
- [ ] Start/end scheduling works.
- [ ] Placement and page-type values are understandable in each CMS locale.
- [ ] Public ad appears in the intended slot and responsive format.
- [ ] Missing ad image does not create blank horizontal space or page zoom-out.
- [ ] Delete/deactivate actions use confirmation.

## 10. CMS system modules

### 10.1 Notifications `/admin/notifications`

- [ ] Notification list loads.
- [ ] Unread/read state updates correctly.
- [ ] Notification links open the right page.
- [ ] Empty state works.
- [ ] Polling or refresh does not duplicate notifications or toasts.

### 10.2 Audit logs `/admin/audit-logs`

- [ ] Audit list loads with filters and pagination.
- [ ] Audit detail opens the correct record.
- [ ] Old/new values are readable and safely formatted.
- [ ] No edit/delete controls appear.
- [ ] View-only permission behavior is correct.
- [ ] Long values do not create page-level overflow.

### 10.3 Admin users `/admin/admin-users`

Test as super admin and as non-super-admin.

- [ ] Only super admin can access the module.
- [ ] Admin list loads as cards on phones and a table on larger screens.
- [ ] Create account validates name, email, phone, designation and bio limits.
- [ ] Password fields show/hide correctly.
- [ ] Password rules hint appears and matches server rules.
- [ ] Unsaved changes warn before leaving a dirty account form.
- [ ] Account creation sends/sets the intended activation state.
- [ ] Permission grants can be assigned and removed.
- [ ] View-only account behavior is correct.
- [ ] Account deactivation prevents login.
- [ ] Reactivation restores login.
- [ ] Deletion requires confirmation and prevents later login.
- [ ] Password reset behavior works.
- [ ] An account with `create`/`edit` but no `view` is tested and documented.
- [ ] A no-grant admin can still access only allowed profile/password/dashboard areas.

### 10.4 Site settings `/admin/settings`

#### Site and branding

- [ ] Site name saves and appears in the public/CMS/auth interfaces.
- [ ] Tagline saves when non-empty.
- [ ] Empty tagline saves correctly.
- [ ] Logo can be selected from image media.
- [ ] Logo appears in the intended public and CMS locations.
- [ ] Remove logo works and the default mark returns.
- [ ] Favicon and Apple touch icon load.

#### Login page background

- [ ] Login page settings are visible only to authorized staff.
- [ ] Image picker lists only valid image media.
- [ ] User-uploaded image appears in the cropper.
- [ ] Cropper frame has the intended desktop/laptop ratio.
- [ ] Dragging moves the focal subject.
- [ ] Arrow keys move the focal subject.
- [ ] Plus/minus buttons change zoom.
- [ ] Zoom slider changes zoom.
- [ ] No mouse-wheel action unexpectedly zooms the browser or image.
- [ ] Live desktop preview shows the uploaded image.
- [ ] Live laptop preview shows the uploaded image.
- [ ] Live phone preview shows the intended auth layout.
- [ ] Preview updates immediately after drag and zoom changes.
- [ ] Preview column stacks on the right on large CMS layouts.
- [ ] Preview moves below the cropper on narrow CMS layouts.
- [ ] Save persists image, focal point and zoom.
- [ ] Reloading settings restores the same crop state.
- [ ] Reloading `/admin/login` restores the same crop state.
- [ ] Removing the image returns to the bundled default.
- [ ] Failed uploaded image falls back without leaving a blank panel.
- [ ] Browser zoom at 80%–200% does not reveal blank space in `/admin/login`.
- [ ] Dirty crop changes warn before navigation.

#### Upload settings and diagnostics

- [ ] Image and video size ceilings save within server hard limits.
- [ ] Invalid ceilings are rejected with useful errors.
- [ ] PHP upload limits and disk diagnostics display correctly.
- [ ] Upload self-test succeeds when configuration is valid.
- [ ] Upload self-test failure explains what to fix.

#### Static pages

- [ ] About, Contact, Editorial Policy and Privacy Policy titles save.
- [ ] Rich-text bodies save and render safely.
- [ ] Static-page title limit and counter work.
- [ ] Dirty static-page form warns before leaving.
- [ ] Public static pages reflect saved content.

#### Contact, social, SEO, comments and display

- [ ] Contact address, phone and email save with validation.
- [ ] Social URLs save with validation.
- [ ] SEO description and robots rules save correctly.
- [ ] Sitemap line is preserved when robots rules are edited.
- [ ] Comments enabled/disabled state changes public behavior.
- [ ] Numeral setting changes the intended display format.
- [ ] Secondary calendar setting changes the intended date display.
- [ ] Each group saves independently without overwriting another group.
- [ ] Unsaved changes in one settings group warn before leaving.

## 11. Accessibility pass

Run this section on representative public, reader, auth and CMS pages.

- [ ] Keyboard can reach every interactive control.
- [ ] Focus order follows the visual order.
- [ ] Focus is not trapped outside an open dialog/drawer.
- [ ] Escape closes dialogs, menus and drawers.
- [ ] Focus returns to the trigger after dialog/drawer close.
- [ ] Skip link is visible on focus and works.
- [ ] Links have descriptive accessible names.
- [ ] Icon-only buttons have accessible labels.
- [ ] Form fields have labels.
- [ ] Required fields and invalid fields are announced.
- [ ] `aria-invalid` and error descriptions update after failed submission.
- [ ] Repeated unchanged errors are announced again after each failed submit.
- [ ] Character counters are announced near the configured threshold.
- [ ] Tables have appropriate captions/headers or equivalent accessible labels.
- [ ] Sort controls announce their current sort direction.
- [ ] Pagination announces current/disabled pages.
- [ ] Images have useful alt text or intentionally empty alt text when decorative.
- [ ] Decorative motion stops with `prefers-reduced-motion`.
- [ ] Moving content pauses while focused/hovered as designed.
- [ ] Contrast passes in light and dark themes.
- [ ] No control relies on color alone to communicate state.
- [ ] NVDA can complete login, article creation, analytics navigation and settings save.
- [ ] Zoom to 200% does not hide controls or create inaccessible horizontal scrolling.

## 12. Failure and recovery testing

- [ ] Disable network before loading home; verify a useful error/recovery state.
- [ ] Disable network while searching; verify a useful error message.
- [ ] Disable network while opening the media picker; restore network and retry.
- [ ] Fail an article cover image; verify fallback/retry behavior.
- [ ] Fail a login background image; verify bundled fallback.
- [ ] Submit every major form with invalid data; verify field-level errors.
- [ ] Submit a dirty form, navigate away and cancel the warning; verify data remains.
- [ ] Submit a dirty form, navigate away and confirm; verify navigation completes.
- [ ] Reload during a resumable upload; verify resume behavior.
- [ ] Open a stale/expired link; verify an understandable 404 or expired state.
- [ ] Use browser Back and Forward through dialogs, forms, listings and auth pages.
- [ ] Open two tabs and save conflicting settings; verify the result is understandable.
- [ ] Expire the session while editing; verify the user is redirected without losing an unexplained error.

## 13. Performance and visual stability

- [ ] Build production assets with `npm run build`.
- [ ] Build SSR assets with `npm run build:ssr`.
- [ ] Start and verify the Inertia SSR server if enabled.
- [ ] Confirm public pages do not download CMS bundles.
- [ ] Confirm heavy editor/drag-and-drop code loads only on pages that need it.
- [ ] Reload home on Slow 4G; verify text appears before large images.
- [ ] Reload an article on Slow 4G; verify no major content jump.
- [ ] Measure LCP, CLS and INP on deployed pages using Lighthouse/PageSpeed with mobile throttling.
- [ ] Confirm lead image priority and below-fold lazy loading.
- [ ] Confirm failed ads/media do not stretch the page or force phone zoom-out.
- [ ] Confirm repeated navigation does not duplicate toasts, polling or event listeners.
- [ ] Confirm no memory leak or runaway polling after navigating between CMS pages.

## 14. SEO and public metadata

- [ ] Home has the expected title, description and canonical URL.
- [ ] Article pages have title, description, canonical, Open Graph and article metadata.
- [ ] Listing/category pages have appropriate metadata.
- [ ] Gallery/video pages have appropriate metadata.
- [ ] Static pages have appropriate metadata.
- [ ] 404/500 pages are not indexed unintentionally.
- [ ] Sitemap URLs are reachable and valid.
- [ ] RSS feed is valid XML with correct links and dates.
- [ ] Robots rules include required admin/account/search disallows.
- [ ] Public URLs use the real production `APP_URL`.

## 15. Final sign-off

- [ ] No critical or high frontend bugs remain.
- [ ] All owner/browser test items above are checked or have an accepted exception.
- [ ] All failed tests have an issue number, owner and retest requirement.
- [ ] `npm run check` result is recorded, including any docs-only formatting failure.
- [ ] `npm run types:check` passes.
- [ ] `npm run test` passes.
- [ ] `npm run i18n:check` passes.
- [ ] `composer lint` passes.
- [ ] `composer types:check` passes.
- [ ] `php artisan test` passes on the private MySQL test database.
- [ ] Production build and SSR build complete.
- [ ] Production CSP has been tested with all required frontend resources.
- [ ] Database backup is complete.
- [ ] First super admin exists and can log in.
- [ ] Scheduler and queue worker are running.
- [ ] `APP_URL` is the real production address.
- [ ] Core Web Vitals/INP have been recorded.
- [ ] Final reviewer has signed off.

## 16. Test record

| Date | Tester | Browser/device | Commit | Result | Issue links/notes |
| --- | --- | --- | --- | --- | --- |
|  |  |  |  |  |  |
|  |  |  |  |  |  |
|  |  |  |  |  |  |

