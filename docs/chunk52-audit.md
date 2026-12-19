# Chunk 52 — Admin layout diagnosis

## Reproduction and diagnosis

- `phpunit.xml` sets `DB_CONNECTION=mysql` and `DB_DATABASE=jananews_test`; no test command targets the developer database.
- A local browser login could not be completed with the available demo credentials. The authenticated browser did render `/admin` with its shell, and client-side navigation from the dashboard to the article list and back retained the sidebar and navbar.
- The Fortify feature test now follows the actual login redirect using `X-Inertia: true` and the current asset version. For super-admin, limited-admin, and zero-permission-admin users, `/admin` returns an `admin/dashboard` page object. Its full-page and Inertia responses have matching component, URL, version, prop keys, auth identity/role/grants, flash, locale, and notification props. There is no 409 or `X-Inertia-Location`; the admin response excludes public navigation, site, and ticker props.
- Therefore, missing/deferred auth props, stale permission grants, root-view mismatch, and an asset-version conflict are not supported as causes by the tested flow. Public/reader props remain conditionally shared by their existing route namespaces.
- Before the fix, `resources/js/app.tsx:61-81` loaded the admin layout into the module-level `staffLayouts` map, then returned the page without a page-level layout; the separate callback read that map and could return `undefined` at line 81. Inertia React v3 then renders without a layout when the page has no `layout` and its default-layout callback returns `undefined` (installed implementation, `node_modules/@inertiajs/react/dist/index.js:173-175`). This identifies a silent layout-resolution failure mode in the client code. The resolver awaited the layout import before returning the page, however, so a cache miss was not reproduced in the standard flow.

## Root-cause confidence

The reported login-to-dashboard failure was not reproducible with a browser account, so the exact runtime trigger cannot be claimed as conclusively established. The evidence rules out the backend shared-prop hypothesis in the tested Fortify redirect flow. The confirmed implementation weakness was the admin shell's indirect dependency on a mutable cache plus a silent undefined fallback; this has been removed in `resources/js/app.tsx:67-92` and `resources/js/ssr.tsx:32-42`. Admin page resolution now attaches `AdminLayout` directly from the page name in both client and SSR resolvers, and the default-layout fallback explicitly does not handle admin pages.

The browser also logged `ReactDOMClient.createRoot()` being called twice from the Inertia React mount during a full page load. A full reload still rendered the shell, so this warning is not evidence that it caused the missing-layout symptom and was not changed as part of this fix.

## Fix and regression coverage

- `HandleInertiaRequests` eagerly builds `auth.user`, `auth.role`, and `auth.permissions` from the authenticated user and includes the complete admin auth object with `Inertia::always`.
- Client and SSR admin resolvers attach the admin layout directly to the resolved page. Layout choice does not inspect permissions.
- Admin shell props and permission checks tolerate missing or malformed auth/permission values. The content-only error boundary preserves the shell and shows a localized reload fallback.
- Pest covers the followed Fortify redirect, full-page comparison, super-admin and limited-admin grants, permission changes followed by a new login, zero-permission dashboard payloads, and partial admin responses.
- Frontend tests cover page-name layout mapping, absent/malformed permission props, shell rendering with missing or empty permissions, the first authenticated dashboard props, and the error fallback.
