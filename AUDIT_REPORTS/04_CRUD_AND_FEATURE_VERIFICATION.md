# CRUD and Feature Verification

## Status legend

- **PASS:** Frontend and backend evidence, validation/auth/response handling, and tests exist.
- **PARTIAL:** Implemented but with an identified gap or limited test evidence.
- **NOT TESTED:** Static or route evidence exists but no safe live verification was possible.

| Module              | Operation                                     | Frontend | API  | Backend | Validation | Authorization | Database | Test Coverage | Result                                         |
| ------------------- | --------------------------------------------- | -------- | ---- | ------- | ---------- | ------------- | -------- | ------------- | ---------------------------------------------- |
| Staff auth          | Login/reset/verify/logout                     | PASS     | PASS | PASS    | PASS       | PASS          | PASS     | PASS          | PASS                                           |
| Reader auth         | Register/login/reset/verify/logout            | PASS     | PASS | PASS    | PASS       | PASS          | PASS     | PASS          | PASS                                           |
| Articles            | Create direct/scheduled/published             | PASS     | PASS | PASS    | PASS       | PASS          | PASS     | PASS          | PASS                                           |
| Articles            | Edit published/scheduled                      | PASS     | PASS | PASS    | PASS       | PASS          | PASS     | PASS          | PASS                                           |
| Articles            | Archive/repost/publish-now/correct            | PASS     | PASS | PASS    | PASS       | PASS          | PASS     | PASS          | PASS                                           |
| Categories          | CRUD/reorder                                  | PASS     | PASS | PASS    | PASS       | PASS          | PASS     | PASS          | PASS                                           |
| Tags                | CRUD/search                                   | PASS     | PASS | PASS    | PASS       | PASS          | PASS     | PASS          | PASS                                           |
| Contributors        | CRUD/search                                   | PASS     | PASS | PASS    | PASS       | PASS          | PASS     | PASS          | PASS                                           |
| Media               | Upload/list/update/delete/picker              | PASS     | PASS | PASS    | PASS       | PASS          | PASS     | PASS          | PARTIAL — mobile ad reference gap              |
| Chunked media       | Init/chunk/status/complete/cancel             | PASS     | PASS | PASS    | PASS       | PASS          | PASS     | PASS          | PASS                                           |
| Galleries           | CRUD/status/items/reorder                     | PASS     | PASS | PASS    | PASS       | PASS          | PASS     | PASS          | PASS                                           |
| External videos     | Create/update/delete/resolve                  | PASS     | PASS | PASS    | PASS       | PASS          | PASS     | PASS          | PASS                                           |
| Homepage            | Sections/items/ordering/features              | PASS     | PASS | PASS    | PASS       | PASS          | PASS     | PASS          | PASS                                           |
| Breaking news       | CRUD/reorder                                  | PASS     | PASS | PASS    | PASS       | PASS          | PASS     | PASS          | PASS                                           |
| Notice strips       | CRUD/reorder/toggle                           | PASS     | PASS | PASS    | PASS       | PASS          | PASS     | PASS          | PASS                                           |
| Comments            | Guest/reader submit/moderate/bulk             | PASS     | PASS | PASS    | PASS       | PASS          | PASS     | PASS          | PASS                                           |
| Newsletter          | Subscribe/confirm/unsubscribe/export          | PASS     | PASS | PASS    | PASS       | PASS          | PASS     | PASS          | PASS                                           |
| Advertising         | Networks/campaigns/ads/placements             | PASS     | PASS | PASS    | PASS       | PASS          | PASS     | PASS          | PARTIAL — mobile media deletion                |
| Admin accounts      | CRUD/activate/deactivate/password/permissions | PASS     | PASS | PASS    | PASS       | PASS          | PASS     | PASS          | PASS                                           |
| Audit logs          | List/details                                  | PASS     | PASS | PASS    | PASS       | PASS          | PASS     | PASS          | PASS                                           |
| Analytics           | Dashboard/reporting/view beacon               | PASS     | PASS | PASS    | PASS       | PASS          | PASS     | PASS          | PASS                                           |
| Settings            | Tabs/update/reset-by-tab/audit                | PASS     | PASS | PASS    | PASS       | PASS          | PASS     | PASS          | PASS                                           |
| Public search       | Search/filter/pagination                      | PASS     | PASS | PASS    | PASS       | PASS          | PASS     | PASS          | PARTIAL — `/search` with no `q` redirects home |
| Sitemap/feed/robots | Read-only generation                          | PASS     | PASS | PASS    | PASS       | PASS          | PASS     | PASS          | PASS                                           |

## Live smoke checks

The temporary local server returned HTTP 200 for `/`, `/robots.txt`, `/sitemap.xml`, `/sitemap-news.xml`, `/rss`, `/latest`, `/photos`, `/video`, static pages, and `/admin/login`. `/search` returned 302 without a `q` parameter, missing article IDs returned 404, and unauthenticated `/admin/settings` returned 302 to `/admin/login`. No 5xx route was reproduced in the smoke set.
