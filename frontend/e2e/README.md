# E2E accessibility and viewport tests

Playwright specs in this folder run in the CI a11y stage.

- a11y.spec.ts: axe WCAG 2.2 AA audit on every page.
- viewport.spec.ts: layout checks on every page at 1280x720, 1366x768, 1440x900 and 1920x1080. Each page must have no horizontal overflow (scrollWidth <= clientWidth). Visible banner, navigation, main and contentinfo landmarks must not overlap (1px tolerance) and must end within clientWidth.

Both specs share the page list in support/pages.ts, the E2E auth mock (.env.e2e) and support/mockApi.ts. The viewport spec adds long news and tool text (fixtures/long-text.ts) to exercise wrapping.

Run from frontend/:

- All e2e specs: npx playwright test
- Viewport only: npx playwright test e2e/viewport.spec.ts
- Axe only: npx playwright test e2e/a11y.spec.ts

Failures name the overlapping landmark pair and the overlap size, or the overflow amount.
