# Architecture

**Coverage: architecture documents and selected route/domain code.**

## Shape

- Single Laravel application, split into domain modules under
  `app/Domains/{Module}`.
- Public reader portal, reader account routes under `/account`, and staff CMS
  under `/admin`.
- Laravel/Inertia/React, TypeScript, Wayfinder, MySQL, and public-page Inertia
  SSR.
- Staff accounts and reader accounts are separate authentication flows.
- Editorial changes are organized through domain Actions; published content is
  the source for public article reads.
- Media, settings, taxonomy, geography, homepage, breaking/news notice,
  engagement, advertising, notifications, audit, and analytics concerns have
  dedicated domains.

## Positive design choices observed

- Server routes apply authentication, active/verified staff checks, and
  permission middleware.
- Fine-grained permissions are explicit; administrator-account management
  uses a separate gate.
- Public read routes and reader account routes are distinct.
- Media and rich-text inputs are validated server-side; content-building code
  re-fetches and verifies referenced media records.
- `phpunit.xml` targets a dedicated MySQL database named `jananews_test`.

## Documentation drift

- `.github/copilot-instructions.md` points to architecture/playbook files at
  root `docs/`, but the files are under `docs/backend/`.
- The available architecture document describes a notice-strip pause control,
  while the current frontend reference says its omission is an owner decision.
- Permission names in README/build-playbook differ from the current route
  middleware/catalogue. See
  [04_MAINTAINABILITY_AND_CODE_QUALITY.md](./04_MAINTAINABILITY_AND_CODE_QUALITY.md).

## Limitation

This is not a full call-graph, deployment-topology, or schema-normalization
review. The deployed topology and service boundaries remain unknown.
