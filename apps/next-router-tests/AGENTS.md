# `@usebacklit/next-router-tests`

The tests of the Next.js router adapter, `@usebacklit/ui/next`. It is a private app, not a package, and it is not published.

- It is a minimal Next.js app on the App Router. It imports `@usebacklit/ui` from its build output, as an app does.
- `src/providers.tsx` gives `nextRouter` to `BacklitProvider` in the root layout. Each page shows `src/router_probe.tsx`, which uses the adapter through `useRouter` and `useNavigationBlocker`.
- `app/slow/page.tsx` is a server component that waits 1.5s, so that a test sees the pending state of a navigation.
- The tests in `tests/` are Playwright tests. The `test` script runs `next build`, then `playwright test`, which starts `next start`.
- Headless Chromium shows no dialog on `page.close`, so the test of the warning of the browser goes to a page outside the app.
