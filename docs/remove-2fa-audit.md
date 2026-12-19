# Chunk 50 — 2FA removal audit

Audit completed before implementation on 2026-12-19. Installed `laravel/fortify` is v1.45.0. `phpunit.xml` targets the dedicated `jananews_test` database.

## Current behavior and data

- `config/fortify.php` enables password reset, email verification, and `Features::twoFactorAuthentication(['confirm' => true, 'confirmPassword' => true])`. Fortify v1.45 registers TOTP routes only when the feature is enabled, but its route file registers the confirmation POST/status endpoints unconditionally (and the GET view whenever Fortify views are enabled). Keep password reset and email verification; remove the 2FA feature and omit those confirmation routes from the app's retained auth routes.
- `FortifyServiceProvider` has a custom TOTP challenge redirect/view and `Fortify::confirmPasswordsUsing`. The latter exists to support only the confirmation feature used by 2FA; remove it with that feature. Keep the custom email-or-phone password login, password reset action, login view, reset views, verification view, and rate limiter.
- `User` uses `TwoFactorAuthenticatable` and hides the two secret columns. The three columns `users.two_factor_secret`, `users.two_factor_recovery_codes`, and `users.two_factor_confirmed_at` are present in the configured application database.
- `reader_verification_codes` is present in that database. A read-only query found no current `site_settings` rows matching `security.%`; the seeder and settings code define the six keys `security.staff_login_2fa`, `security.reader_registration_2fa`, `security.reader_login_2fa`, `security.otp_expiry_minutes`, `security.otp_max_attempts`, and `security.otp_resend_seconds`.
- The existing Security page (`admin/settings/security`) hosts both the password-change form and TOTP UI. Preserve the password form as a Password page; it already requires the current password in its own validation. The separate admin Site Settings “Security” group contains only the 2FA settings and can be removed.
- Current password-confirmation routes are `GET/POST admin/user/confirm-password` (`password.confirm`, `password.confirm.store`) and `GET admin/user/confirmed-password-status` (`password.confirmation`). Fortify registers these independently of its 2FA feature. `RequirePassword` on `GET admin/settings/security` redirects to that confirmation route. There is no remaining non-2FA requirement for it once the Password page no longer uses `RequirePassword`; remove the controller override, view, routes and confirmation tests.
- Current TOTP routes: `GET/POST admin/two-factor-challenge`; `POST/DELETE admin/user/two-factor-authentication`; `POST admin/user/confirmed-two-factor-authentication`; and `GET/POST admin/user/two-factor-qr-code`, `two-factor-recovery-codes`, and `two-factor-secret-key`. All are Fortify feature routes.
- Current reader code routes: `GET/POST account/verify-code`, plus `/resend` and `/cancel`. The reader route group also contains independent registration, login, reset, verification-link, profile, and bookmark routes; keep those.
- The application's admin route group currently applies `EnsureStaffHasTwoFactor` to every CMS route. Remove this middleware so password-only login reaches the CMS.

## Match inventory and decisions

| Area / matches | Decision |
|---|---|
| `config/fortify.php`: `Features::twoFactorAuthentication` and its `confirmPassword` option | Delete the feature entry. Keep `resetPasswords()` and `emailVerification()`. Since the installed package always adds confirmation endpoints, use Fortify's `ignoreRoutes()` and register only the retained Fortify login/reset/email-verification routes. |
| `app/Providers/FortifyServiceProvider.php`: 2FA redirect, challenge view, `confirmPasswordsUsing`, confirmation view | Delete the 2FA hooks and the confirmation override/view. Keep login by email or phone, reset, email-verification, and rate limiting. |
| `app/Actions/Fortify/RedirectStaffForTwoFactorAuthentication.php`; `app/Http/Middleware/EnsureStaffHasTwoFactor.php`; `app/Http/Requests/Settings/TwoFactorAuthenticationRequest.php`; `app/Domains/Identity/Actions/ResetStaffTwoFactor.php` | Delete as 2FA-only. Remove middleware registration and the reset command. |
| `app/Domains/Identity/Models/User.php`; `tests/Feature/Auth/AuthenticationTest.php`; `tests/Feature/Database/DemoSeederTest.php` | Remove the Fortify trait and references to its three columns. Keep model login/profile/soft-delete behavior and the demo-admin test, minus its 2FA-only null assertion. |
| `app/Http/Controllers/Settings/SecurityController.php`, `app/Http/Requests/Settings/TwoFactorAuthenticationRequest.php`, `routes/admin.php`, `resources/js/pages/admin/settings/security.tsx` | Retain and move only the password-change behavior to a Password route/page. Delete TOTP props, request checks, `RequirePassword`, and the Security page. Keep profile and appearance settings. |
| `app/Domains/Readers/Http/Controllers/Public/ReaderCodeController.php`, `ReaderCodeVerifyRequest.php`, `ReaderCodeService.php`, `ReaderVerificationCode.php`, `ReaderRegistrationCode.php`, `ReaderLoginCode.php`, `Reader` verification-code relation, reader code routes and `readers:prune-codes` schedule/command | Delete the code-only flow. Rewrite `ReaderAuthController` to sign readers in normally and send the existing email-verification link. Keep `ReaderVerificationController`, `ReaderVerifyEmail`, reader password reset, and all other reader account behavior. |
| Settings backend: `SecuritySettings`, security entries in `SiteSettingValues` and `SiteSettingSeeder`, security props/validation in `SiteSettingController` and `UpdateSiteSettingsRequest`, security values in `UpdateSiteSettings` | Delete the six 2FA keys and the 2FA-only validation/cache path. Preserve the other site-setting groups and empty-value handling. |
| `routes/console.php` reset/prune code imports and commands | Delete only `jananews:reset-2fa`, `readers:prune-codes`, and their schedule. Keep the article publishing, comment notification, analytics, media-conversion, and other commands. |
| Frontend `admin/auth/two-factor-challenge.tsx`, `reader/verify-code.tsx`, `lib/reader-code.ts` and its test, `routes/two-factor` helpers, and any generated challenge/code bundles | Delete/regenerate 2FA-only assets. Preserve login, password reset, reader registration/login, email verification, and the password form. |
| `resources/js/pages/admin/settings/index.tsx`, `en.ts`, `bn.ts` | Remove the Site Settings Security group and 2FA/OTP/recovery/code keys from both dictionaries. The password page's labels remain localized in both languages; rename the nav label to Password. |
| Tests: TOTP case in `AuthenticationTest`; TOTP-only cases in `Settings/SecurityTest`; all cases in `TwoFactorControlTest`; `PasswordConfirmationTest`; `reader-code.test.ts`; 2FA assertion in `DemoSeederTest` | Delete 2FA-only coverage, retain and relocate password-update coverage, remove the demo assertion, and add password-only login, reader plain-flow, legacy URL, migration, and audit raw-fallback coverage. |
| Migrations `2026_12_10_000043_add_two_factor_authentication_columns_to_users_table.php` and `2026_12_15_000001_create_reader_verification_codes_table.php` | Keep as historical migrations so fresh installs still run. Add a later reversible migration to drop the columns/table and exactly the six seeded 2FA setting keys. Do not edit audit logs or notifications. |
| `docs/backend/progress.md`, `docs/backend/chunk42-progress.md`, `docs/backend/staff-management-audit.md`, and older progress/history references | Keep historical records; mark the Chunk 50 removal as superseding their old state rather than rewriting the history. Update the current architecture and build playbook. |
| `.github/copilot-instructions.md` | Rewrite the current stack/security rules to prohibit future 2FA/OTP/recovery-code features. This intentional policy statement is the one expected source match. |
| `ReaderRegisterRequest`, `ReaderLoginRequest`, reader password requests and `ReaderVerificationController` | Keep. `password.confirmed` in password validation means the new password matches its confirmation field; it is unrelated to Fortify's password-confirmation route. The reader email-verification link is also unrelated to 2FA. |
| Audit log rendering and stored audit/notification rows | Keep. Historical action names and rows must continue to render using the existing raw-action fallback; migrations must not delete these rows. |

## Existing test coverage

- `AuthenticationTest` covers email/phone password login and blocking inactive/deleted staff; only its final TOTP challenge case is 2FA-only.
- `Settings/SecurityTest` has TOTP page/setup/disable cases and three useful password-update/settings-page cases. Retain the password behavior coverage under the Password page.
- `TwoFactorControlTest` covers site-setting 2FA controls, staff reset, reader code issuance/verification, and pruning; all cases are 2FA-only.
- `PasswordConfirmationTest` covers Fortify's confirmation endpoints and phone confirmation. Remove it because the confirmation feature has no remaining consumer.
- `DemoSeederTest` has one 2FA-only assertion; retain the rest.
- `resources/js/lib/__tests__/reader-code.test.ts` tests only the removed code-normalization helper.

## Existing route middleware

Fortify's `password.confirm` middleware protects only the TOTP enable/confirm/disable, QR, secret, and recovery-code endpoints. The `RequirePassword` middleware on the old Security GET route depends on Fortify's confirmation page. No ordinary password login, password reset, profile, or reader route uses that confirmation feature. Removing the two-factor feature and moving the password form to a route without `RequirePassword` allows removal of `confirmPasswordsUsing` and all confirmation routes.

## Read-only database and route checks

Database checks used SELECT-only `information_schema` and `site_settings` queries against the configured application connection:

- `users.two_factor_secret`: present.
- `users.two_factor_recovery_codes`: present.
- `users.two_factor_confirmed_at`: present.
- `reader_verification_codes`: present.
- `site_settings` `setting_key LIKE 'security.%'`: no rows currently present; the exact six project keys are nevertheless in the seeder/code and will be removed by the migration if present at deployment.

Before removal, `php artisan route:list` showed all TOTP routes, reader `/account/verify-code` routes, and the three password-confirmation routes listed above. The `GET /admin/settings/security` route used `Illuminate\Auth\Middleware\RequirePassword`; `PUT /admin/settings/password` validates `current_password` independently.
