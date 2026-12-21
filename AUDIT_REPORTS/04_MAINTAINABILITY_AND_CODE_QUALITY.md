# Maintainability and Code Quality

**Coverage: partial.** Selected architectural, validation, authorization,
media, and settings code was reviewed; this is not a line-by-line code review.

## Strengths

- Domain-oriented Laravel structure keeps editorial, media, identity, reader,
  taxonomy, and settings workflows separated.
- Controllers generally validate and authorize before delegating work to
  Actions or Services.
- Typed enums, request validation, explicit model relations, and focused
  feature tests are used in inspected modules.
- TypeScript is checked without introducing a second lint/build stack; Vite+
  and Wayfinder are already established.

## Findings

### MAINT-01 — Authoritative documentation links are stale

`.github/copilot-instructions.md` names `docs/ARCHITECTURE.md` and
`docs/BUILD_PLAYBOOK.md`; the files available in the repository are under
`docs/backend/`. This creates avoidable onboarding and implementation
ambiguity.

### MAINT-02 — Permission terminology in docs differs from implementation

`README.md` and `docs/backend/BUILD_PLAYBOOK.md` refer to `settings.manage`,
while the current permission catalogue/routes use distinct settings view/edit
permissions. This can mislead staff-grant configuration and should be
reconciled against the actual enum and route middleware.

### MAINT-03 — Test and CI coverage can drift

The local frontend suite passes, but the CI workflow does not run it or the SSR
build. See [08_TESTING_AND_CI.md](./08_TESTING_AND_CI.md).

## Not assessed

Full duplication/complexity metrics, PHPStan baseline debt, bundle dependency
boundaries, every Action/Policy pair, and all migration naming/index
conventions. No source was changed.
