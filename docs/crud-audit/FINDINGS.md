# Chunk 57 — CRUD Audit Findings

Use this block for every finding:

### F-<number> — <short title>

- Module / operation: <module> / <Create|Read|Update|Delete|Other: ...>
- Layer: <backend|frontend|both>
- What I did: <the exact action or request>
- Expected: <what should happen>
- Actual: <what happens>
- Evidence: <test name and result, or file:line, or recipe>
- Who/what is affected: <users, data, public pages>

### F-1 — Stale workflow code remains in progress documentation

- Module / operation: Documentation / Other: implementation drift
- Layer: backend
- What I did: Compared the current article routes, state enum, migration and authoritative architecture override with the article workflow/revision text in the build-progress documentation.
- Expected: Operational documentation should clearly identify retired revision/review behavior and not present it as implemented behavior without historical labeling.
- Actual: [BUILD_PLAYBOOK.md](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/docs/backend/BUILD_PLAYBOOK.md#L840-L913) contains detailed revision, claim, approve, reopen and revision-publish instructions, while [ARCHITECTURE.md](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/docs/backend/ARCHITECTURE.md#L5-L17) and [BUILD_PLAYBOOK.md](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/docs/backend/BUILD_PLAYBOOK.md#L1-L15) state that this model is superseded and historical. A separate progress section [progress.md](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/docs/backend/progress.md#L190-L210) describes workflow implementation in an “implemented feature inventory,” despite the current-status note [progress.md](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/docs/backend/progress.md#L1-L8) saying the workflow is superseded.
- Evidence: Current [ArticleStatus.php](/home/uzzal/Desktop/Alex's%20workspace/Works/JanaNews24/app/Domains/Editorial/Enums/ArticleStatus.php) has only scheduled/published/archived. [2026_12_13_000003_remove_article_review_workflow.php](/home/uzzal/Desktop/Alex's%20workspace/Works/JanaNews24/database/migrations/2026_12_13_000003_remove_article_review_workflow.php#L1-L35) removes the workflow schema, and [admin.php](/home/uzzal/Desktop/Alex's%20workspace/Works/JanaNews24/routes/admin.php#L330-L365) exposes direct article routes only.
- Who/what is affected: Future maintainers and auditors relying on stale documentation; no runtime behavior is changed by this finding.

### F-2 — Articles have no CMS delete operation

- Module / operation: Articles / Delete
- Layer: backend
- What I did: Searched the article route group and editorial controllers for a destroy/delete route, action or model method, and ran the gated route/file assertion.
- Expected: If article deletion is a supported CMS operation, it should have an authorized route/action and guarded UI; otherwise it should be clearly omitted.
- Actual: The article route group exposes direct post, update, repost, publish-now, index, create, edit, correction, show and archive only. No article destroy route or DeleteArticle action exists.
- Evidence: [routes/admin.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/routes/admin.php#L330-L365); gated test `it('has no article delete route or delete action in the CMS')` in [ContentCrudAuditTest.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/tests/Audit/ContentCrudAuditTest.php) passed with `RUN_AUDIT_TESTS=1`.
- Who/what is affected: Editors who need to delete articles; article records can only be archived or reposted.

### F-3 — System-view categories can be converted or renamed

- Module / operation: Categories / Update
- Layer: both
- What I did: Created a system-view category and submitted a valid category update that changed its kind to editorial and changed route_key through the gated audit test.
- Expected: A system view must not change kind or route_key, and must remain a protected generated navigation entry.
- Actual: The update request accepted the kind change and removed route_key; it redirected successfully and the database category became editorial with no route_key.
- Evidence: Gated test `it('allows changes that mutate a system-view category kind and route key')` in [ContentCrudAuditTest.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/tests/Audit/ContentCrudAuditTest.php) passed with `RUN_AUDIT_TESTS=1`; the request rules in [CategorySaveRequest.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/app/Domains/Taxonomy/Http/Requests/Admin/CategorySaveRequest.php#L100-L115) only protect kind changes into system-view state and do not protect existing system-view categories.
- Who/what is affected: Navigation and public generated routes for system-view categories such as home/latest/breaking/photos/videos.

### F-4 — Unused system-view categories can be deleted

- Module / operation: Categories / Delete
- Layer: backend
- What I did: Deleted an unused system-view category through the CMS route in the gated audit test.
- Expected: System-view categories should be non-deletable regardless of whether they have children or article usage.
- Actual: The delete route redirected successfully and the category was removed.
- Evidence: Gated test `it('allows deletion of an unused system-view category')` in [ContentCrudAuditTest.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/tests/Audit/ContentCrudAuditTest.php) passed with `RUN_AUDIT_TESTS=1`; [DeleteCategory.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/app/Domains/Taxonomy/Actions/DeleteCategory.php#L10-L32) checks only children and article usage.
- Who/what is affected: Public navigation, generated route pages and homepage/menu integrity.

### F-5 — Tag deletion writes no audit row

- Module / operation: Tags / Delete
- Layer: backend
- What I did: Deleted a tag through the CMS route and queried audit_logs for `tag.deleted`.
- Expected: Every CMS mutation should create an audit row with actor and old/new values.
- Actual: The tag was deleted and article_tag pivots were cascade-removed, but no `tag.deleted` audit row existed.
- Evidence: Gated test `it('deletes tags without an audit log row')` in [ContentCrudAuditTest.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/tests/Audit/ContentCrudAuditTest.php) passed with `RUN_AUDIT_TESTS=1`; [DeleteTag.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/app/Domains/Taxonomy/Actions/DeleteTag.php) contains no AuditLogger call.
- Who/what is affected: Audit completeness and operators investigating tag removal.

### F-6 — Article index has filters but no sorting control

- Module / operation: Articles / Read
- Layer: frontend
- What I did: Inspected the article index filter definitions and ran the gated frontend source assertion.
- Expected: The article list should expose sorting when sorting is required by the CMS CRUD behavior.
- Actual: The index has scope, status, category, author, date and search filters, but no `sort`, `sort_by` or `order` filter and the backend fixed order is published_at descending then id descending.
- Evidence: Gated test `it('shows no explicit article sort control in the article index source')` in [content-crud.test.tsx](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/resources/js/**audit**/content-crud.test.tsx) passed with `RUN_AUDIT_TESTS=1`; [ArticlesIndex](/home/uzzal/Desktop/Alex's/workspace/Works/JanaNews24/resources/js/pages/admin/articles/index.tsx#L60-L95); [ArticleController.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/app/Domains/Editorial/Http/Controllers/Admin/ArticleController.php#L30-L55).
- Who/what is affected: Editors needing to sort article lists by a field other than the fixed publication/id order.

### F-7 — Completed upload sessions are not protected from media deletion

- Module / operation: Media / Delete
- Layer: backend
- What I did: Created a completed `media_upload_sessions` row whose `media_id` referenced a media row, then deleted the media through the CMS route.
- Expected: A media row referenced by a completed upload session should be protected, or the upload session reference should be removed before deletion.
- Actual: The delete route redirected without errors and the media row was soft-deleted while the completed session still referenced it.
- Evidence: Gated test `it('refuses deletion of media referenced by a completed upload session')` in [MediaCrudAuditTest.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/tests/Audit/MediaCrudAuditTest.php#L322-L350) failed with `Session is missing expected key [errors]` under `RUN_AUDIT_TESTS=1`; [DeleteMedia.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/app/Domains/Media/Actions/DeleteMedia.php#L44-L62) does not query `media_upload_sessions`.
- Who/what is affected: Completed upload records, media-library integrity and future upload-status responses.

### F-8 — External videos used by articles can be deleted

- Module / operation: External videos / Delete
- Layer: backend
- What I did: Attached an external video to an article via `article_media`, then deleted the video through the CMS route.
- Expected: A video referenced by an article should be protected from deletion or its article references should be removed in a transaction.
- Actual: The delete route redirected without validation errors and the video was soft-deleted while the article pivot still referenced it.
- Evidence: Gated test `it('refuses deletion of an external video used by an article')` in [MediaCrudAuditTest.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/tests/Audit/MediaCrudAuditTest.php#L352-L381) failed with `Session is missing expected key [errors]` under `RUN_AUDIT_TESTS=1`; [UpdateExternalVideo.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/app/Domains/Media/Actions/UpdateExternalVideo.php#L69-L91) soft-deletes without checking article usage.
- Who/what is affected: Published or scheduled articles that embed the deleted video; public article video rendering and restore semantics.

### F-9 — Variant job writes a JPEG fallback despite WebP-only requirements

- Module / operation: Media / Variants
- Layer: backend
- What I did: Uploaded an image, ran `GenerateImageVariants`, and asserted that its variants contained no `1024_jpeg` key.
- Expected: The variant job should produce WebP variants only.
- Actual: The job created a `1024_jpeg` variant and stored it in the media `variants` JSON.
- Evidence: Gated test `it('does not store a 1024 JPEG variant when the variant job is required to produce WebP only')` in [MediaCrudAuditTest.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/tests/Audit/MediaCrudAuditTest.php#L383-L423) failed with `Expecting [...] not to have key '1024_jpeg'`; [GenerateImageVariants.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/app/Domains/Media/Jobs/GenerateImageVariants.php#L105-L115) explicitly writes `1024_jpeg`.
- Who/what is affected: Media variant payloads, storage usage, response shapes and consumers that assume WebP-only variants.

### F-15 — Comment validation reports the wrong maximum body length

- Module / operation: Comments / Public submit validation
- Layer: backend
- What I did: Submitted a 1501-character comment and inspected the returned body validation message.
- Expected: The message should report the enforced 1500-character maximum.
- Actual: The request was rejected, but the message said comments must be within 5000 characters.
- Evidence: Gated test `it('reports the enforced comment body limit in validation messages')` in [EngagementBusinessCrudAuditTest.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/tests/Audit/EngagementBusinessCrudAuditTest.php#L43-L59) failed because the message contained 5000; [StoreCommentRequest.php](/home/uzzal/Desktop/Alex's/workspace/Works/JanaNews24/app/Domains/Engagement/Http/Requests/Public/StoreCommentRequest.php#L19-L38) enforces `max:1500` but says 5000.
- Who/what is affected: Guest and reader commenters receiving misleading validation guidance.

### F-16 — Comment moderation notifications reach staff without the permission

- Module / operation: Comments / Moderator notifications
- Layer: backend
- What I did: Created one active staff member with `comments.moderate` and one active staff member without any comment permission, then ran the comment-moderator notification action.
- Expected: Only staff with comment moderation permission should receive comment-moderation notifications.
- Actual: Both active staff users received the notification.
- Evidence: Gated test `it('notifies only staff with comment moderation permission')` in [EngagementBusinessCrudAuditTest.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/tests/Audit/EngagementBusinessCrudAuditTest.php#L61-L79) failed because the unprivileged user count was 1; [NotifyCommentModerators.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/app/Domains/Notifications/Actions/NotifyCommentModerators.php#L27) calls `activeStaff()` and [NotificationRecipientResolver.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/app/Domains/Notifications/Services/NotificationRecipientResolver.php#L13-L20) returns every active staff user.
- Who/what is affected: Staff without comment moderation access; notification noise and potentially sensitive moderation workload data.

### F-17 — Newsletter confirmation tokens never expire

- Module / operation: Newsletter / Confirmation token
- Layer: backend
- What I did: Created a subscriber with a confirmation token and consent timestamp one year old, then used the confirmation URL.
- Expected: A confirmation token older than its configured lifetime should be rejected.
- Actual: The old token still confirmed the subscriber and redirected successfully.
- Evidence: Gated test `it('rejects a newsletter confirmation token after its one-year lifetime')` in [EngagementBusinessCrudAuditTest.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/tests/Audit/EngagementBusinessCrudAuditTest.php#L81-L99) failed because the response was 302 instead of 404; [NewsletterController.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/app/Domains/Engagement/Http/Controllers/Public/NewsletterController.php#L31-L43) queries only `confirmation_token`, and the table has no token expiry column.
- Who/what is affected: Newsletter subscribers and operators; old confirmation links remain usable indefinitely.

### F-18 — Newsletter unsubscribe tokens are reusable

- Module / operation: Newsletter / Unsubscribe token
- Layer: backend
- What I did: Used the same unsubscribe URL twice.
- Expected: A consumed unsubscribe token should be rejected on the second use.
- Actual: Both uses redirected successfully.
- Evidence: Gated test `it('rejects reuse of an unsubscribe token')` in [EngagementBusinessCrudAuditTest.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/tests/Audit/EngagementBusinessCrudAuditTest.php#L101-L119) failed because the second response was 302 instead of 404; [NewsletterController.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/app/Domains/Engagement/Http/Controllers/Public/NewsletterController.php#L48-L61) does not consume or invalidate the token.
- Who/what is affected: Newsletter unsubscribe links; a previously used link remains reusable and can repeatedly change subscription state.

### F-19 — Deactivating a staff account leaves database session rows

- Module / operation: Identity / Deactivate
- Layer: backend
- What I did: Inserted a database session row for a staff account, called `ManageAdminAccounts::setActive(..., false)`, and queried the sessions table.
- Expected: Deactivation should remove all active sessions for the staff account immediately.
- Actual: The account became inactive, but its database session row remained.
- Evidence: Gated test `it('does not remove database session rows when a staff account is deactivated')` in [IdentityAccessCrudAuditTest.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/tests/Audit/IdentityAccessCrudAuditTest.php#L470-L483) failed because the session row still existed; [ManageAdminAccounts.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/app/Domains/Identity/Actions/ManageAdminAccounts.php#L148-L180) updates `is_active` and writes audit data but does not delete `sessions`.
- Who/what is affected: Deactivated staff accounts; stale session rows remain until the next request or session cleanup.

### F-20 — Custom Form Request validation messages are not localized

- Module / operation: Cross-cutting / I18N validation
- Layer: backend
- What I did: Scanned every Form Request file for Bengali text in custom validation messages and ran the gated 57G test.
- Expected: User-facing validation messages should use the active locale and have both English and Bangla variants.
- Actual: 18 Form Request files contain Bengali hard-coded validation text, including comment, newsletter, reader, article, category, breaking-news, homepage, notice-strip and settings requests.
- Evidence: Gated test `it('keeps custom Form Request validation messages in both languages')` in [CrossCuttingAuditTest.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/tests/Audit/CrossCuttingAuditTest.php#L43-L62) failed with 18 hard-coded files; examples include [StoreCommentRequest.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/app/Domains/Engagement/Http/Requests/Public/StoreCommentRequest.php#L38) and [SaveBreakingNewsRequest.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/app/Domains/BreakingNews/Http/Requests/Admin/SaveBreakingNewsRequest.php#L48).
- Who/what is affected: English-language staff and public users receive Bangla validation messages, and server-side validation localization is inconsistent.

### F-10 — Homepage-used categories can be deleted

- Module / operation: Homepage / Delete category used by section
- Layer: backend
- What I did: Created an editorial category used as a homepage section's source category, then deleted the category through the CMS route.
- Expected: Deleting a category used by a homepage section should be refused or the section should be reset/removed transactionally.
- Actual: The delete route redirected without a validation error and the category was removed.
- Evidence: Gated test `it('refuses deletion of a category used by a homepage section')` in [SitePresentationCrudAuditTest.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/tests/Audit/SitePresentationCrudAuditTest.php#L43-L69) failed with `Session is missing expected key [errors]` under `RUN_AUDIT_TESTS=1`; [DeleteCategory.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/app/Domains/Taxonomy/Actions/DeleteCategory.php#L21-L25) checks only children and article usage, while [homepage_sections migration](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/database/migrations/2026_12_10_000029_create_homepage_sections_table.php#L18) uses `nullOnDelete`.
- Who/what is affected: Category-based homepage sections and public homepage rendering.

### F-11 — Category deletion leaves the live homepage cache stale

- Module / operation: Homepage / Cache invalidation
- Layer: backend
- What I did: Put a value under `home:v2`, deleted a category through the CMS route, and checked whether `home:v2` was removed.
- Expected: Category mutation/deletion should invalidate the homepage cache key actually used by the homepage builder.
- Actual: `home:v2` remained present after category deletion.
- Evidence: Gated test `it('invalidates the live home:v2 cache when a category is deleted')` in [SitePresentationCrudAuditTest.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/tests/Audit/SitePresentationCrudAuditTest.php#L71-L89) failed; [HomepageBuilder.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/app/Domains/Homepage/Services/HomepageBuilder.php#L19-L33) uses `home:v2`, while [Category.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/app/Domains/Taxonomy/Models/Category.php#L175-L181) forgets only `home:v1`.
- Who/what is affected: Public homepage content after category deletion or category state changes.

### F-12 — Breaking-news headline validation message reports the wrong limit

- Module / operation: Breaking news / Validation
- Layer: backend
- What I did: Submitted a 121-character breaking-news headline override and inspected the validation message.
- Expected: The message should report the enforced 120-character limit.
- Actual: The rule rejected the input, but the message reported a 500-character limit.
- Evidence: Gated test `it('reports a 120-character breaking-news headline limit in validation messages')` in [SitePresentationCrudAuditTest.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/tests/Audit/SitePresentationCrudAuditTest.php#L113-L137) failed because the message contained 500; [SaveBreakingNewsRequest.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/app/Domains/BreakingNews/Http/Requests/Admin/SaveBreakingNewsRequest.php#L33-L48) enforces `max:120` but says 500.
- Who/what is affected: CMS editors receiving misleading headline-length guidance.

### F-13 — display.numerals is editable but never exposed or consumed

- Module / operation: Site settings / Display numerals
- Layer: both
- What I did: Saved `display.numerals = en`, fetched the public homepage, and asserted that the setting appeared in `publicSite`.
- Expected: An editable numerals setting should be exposed to the frontend and affect public date/number formatting.
- Actual: `publicSite.numerals` does not exist, and no application code reads `display.numerals`.
- Evidence: Gated test `it('exposes display.numerals to public site settings')` in [SitePresentationCrudAuditTest.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/tests/Audit/SitePresentationCrudAuditTest.php#L139-L156) failed with `Property [publicSite.numerals] does not exist`; [UpdateSiteSettingsRequest.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/app/Domains/Settings/Http/Requests/Admin/UpdateSiteSettingsRequest.php#L94) and [SiteSettingValues.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/app/Domains/Settings/Support/SiteSettingValues.php#L51) define it, but [PublicSiteSettings.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/app/Domains/Settings/Services/PublicSiteSettings.php) does not read it.
- Who/what is affected: Editors selecting English numerals and public readers expecting English numeral formatting.

### F-14 — Existing homepage invalidation test checks a stale cache key

- Module / operation: Homepage / Test coverage
- Layer: backend
- What I did: Compared the existing homepage invalidation test's cache key with the key used by the homepage builder.
- Expected: Existing tests should assert invalidation of the live cache key.
- Actual: The test writes and checks `home:v1`, while the builder uses `home:v2`.
- Evidence: [HomepageAndBreakingNewsAdminTest.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/tests/Feature/HomepageAndBreakingNewsAdminTest.php#L176-L197) uses `home:v1`; [HomepageBuilder.php](/home/uzzal/Desktop/Alex's workspace/Works/JanaNews24/app/Domains/Homepage/Services/HomepageBuilder.php#L19-L33) uses `home:v2`.
- Who/what is affected: Test confidence for homepage invalidation; stale cache behavior may pass an obsolete test.
