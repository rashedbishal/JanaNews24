# CMS Workflow Audit

## Modules

The CMS includes dashboard, articles, corrections, categories, tags, contributors, media/galleries/videos, homepage, breaking news, notice strips, comments, newsletter, advertising, analytics, notifications, audit logs, settings, and staff accounts.

## Permission model

Two staff roles are implemented: super admin and admin. Super admins bypass permission checks. Admins require explicit permission grants and dependency grants. Permission middleware protects all identified mutation routes. Frontend hiding is not used as the authorization boundary.

## Workflow findings

| ID      | Severity | Status         | Finding                                                                                                           |
| ------- | -------- | -------------- | ----------------------------------------------------------------------------------------------------------------- |
| CMS-001 | Medium   | CONFIRMED      | Mobile advertisement media is omitted from central media deletion protection.                                     |
| CMS-002 | Medium   | POTENTIAL      | A live all-role CRUD walkthrough was not possible without staff credentials.                                      |
| CMS-003 | Medium   | POTENTIAL      | Unsaved-change, toast, upload, and cancel behavior should be browser-tested across mobile and dark mode.          |
| CMS-004 | Low      | RECOMMENDATION | UI success copy is not always server-side localized consistently; direct fallback text remains in some CMS paths. |
| CMS-005 | Low      | RECOMMENDATION | Empty-state and pagination behavior should be browser-tested in every module.                                     |

## Article workflow

Article posting, scheduling, editing, publishing, archiving, reposting, and correction operations use domain Actions and audit logging. The implementation follows live-content state rules rather than a review/revision workflow.

## Staff account workflow

The account manager prevents removal/deactivation/demotion of the last active super admin and validates permission dependencies. Email verification is reset when an account email changes.

## Manual limitations

No authorized CMS browser session was available for signed-in CRUD, role switching, upload cancellation, deletion confirmation, or visual workflow testing.
