# UX and Accessibility

**Coverage: partial, source-level.** No browser, assistive-technology, or
cross-device session was performed for this audit.

## Observations

- The application has a Bangla-first interface and English/Bangla
  translations. The login-background previews and auth pages were covered by
  translation-focused frontend tests in the existing suite.
- Auth pages have visible field error handling, labels, and submit-state
  behavior in the inspected implementation.
- Public notice/breaking content pauses on hover/focus and honors reduced
  motion. The frontend specification records the absence of a pause button as
  an explicit owner design decision; this audit does not recast that decision
  as an implementation defect.

## Not verified

- WCAG conformance, contrast ratios, screen-reader announcements, keyboard
  navigation across every CMS form, zoom/reflow, touch-target sizes, or
  real-device layouts.
- Error recovery and localization for every possible backend validation
  failure.

## Recommended manual checks

Test representative public, reader, and admin flows in Bangla and English,
with keyboard only, a screen reader, 200% zoom, reduced motion, narrow mobile
width, and light/dark theme. Capture measurable contrast results for the
primary text, form errors, links, and disabled controls.
