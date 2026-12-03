---
description: Read when authoring or editing tests for a Backlit client package (`design-system`, `ui-core`, `ui`). Covers Vitest browser mode, rendering with `vitest-browser-react`, locators, user interactions, and assertions that retry.
---

# Testing: Vitest

## Contents

Read when authoring or editing tests that run in Vitest browser mode.

- Configuring Vitest browser mode with Playwright and Chromium
- Rendering a component with `vitest-browser-react`, and wrapping it in providers
- Testing a hook with `renderHook`
- Querying with `page` locators, in the priority order of Testing Library
- Interacting with `userEvent` and locator actions from `vitest/browser`
- Asserting with `await expect.element(...)`, which retries
- Filtering, focusing and skipping tests
- Faking the server and the providers that the app gives

## Recommended Defaults

- Tests run in Vitest browser mode, in headless Chromium through the Playwright provider (`@vitest/browser-playwright`). Configure it in `vitest.config.ts`.
- Tests live in `tests/**/*.test.ts` and `tests/**/*.test.tsx`.
- Run tests with `vitest run` from the package folder.
- Filter by file with `vitest run <part of the path>`. Filter by line with `vitest run tests/table.test.tsx:10` (full file name required).
- Filter by test name with `-t "<regex>"`. The pattern matches "describe > test". Pass a file filter with it, because `-t` still loads every file.
- Render a component with `await render(<Component />)` from `vitest-browser-react`. `render` is async. Always await it.
- Pass providers with the `wrapper` option: `render(ui, { wrapper: Providers })`.
- Test a hook of `ui-core` with `await renderHook(() => useHook(), { wrapper })`, and read `result.current`. `ui-core` publishes hooks, and Testing Library names that case as the use of `renderHook`. In other packages, render a component.
- Query with locators, in the priority order of Testing Library:
  1. `getByRole`, with the `name` option
  2. `getByLabelText`, `getByPlaceholder`, `getByText`
  3. `getByAltText`, `getByTitle`
  4. `getByTestId`, only when no role and no text can match the element
- Locators are lazy. A `getBy*` call does not check that the element exists. The assertion checks it.
- Interact through `userEvent` from `vitest/browser`, or through locator actions such as `locator.click()` and `locator.fill(text)`. Each one drives real input in the browser.
- Assert on the page with `await expect.element(locator).<matcher>()`. It retries until the matcher passes or the timeout ends (1000 ms by default). Change the timeout for one call with `expect.element(locator, { timeout })`.
- Await each locator method and each `expect.element`. Vitest fails a test that does not await them.
- Use the matcher that names the state: `toBeDisabled()`, `toBeVisible()`, `toBeChecked()`, `toHaveValue()`, `toHaveTextContent()`, `toHaveAccessibleName()`. Do not read a DOM property and compare it with `toBe`.
- Assert that an element is absent with `await expect.element(locator).not.toBeInTheDocument()`.
- Fake the server with MSW in browser mode (`setupWorker`). Start the worker in a test-context fixture with `auto: true`, and reset its handlers after each test. Override a handler in one test with `worker.use(...)`.
- Pass the providers that the app gives (router, notifications, translations) through the `wrapper`, with an implementation written for the test.
- Vitest resets the keyboard before each test, but not the pointer. Do not depend on the hover state of an earlier test.
- A test file has only imports and tests at its top level. Setup that more than one test uses is imported from `tests/helpers/`, and setup that one test uses lives inside the body of that test.

## Valid Alternatives

- Focus a test with `.only` during local debug. Vitest fails the run in CI when a `.only` is left.
- Skip a test with `.skip`. Mark a planned test with `.todo`, which has no body.
- Filter by project with `--project <name>` when `vitest.config.ts` has more than one project.
- Read the element itself with `await locator.element()` (throws on zero or many matches) or `await locator.query()` (returns `null` on zero matches), only when no matcher can express the check.

## Avoid By Default

- Do not use `@testing-library/react` or `@testing-library/user-event`. In browser mode, `vitest-browser-react` renders, and `userEvent` from `vitest/browser` drives real input. Vitest's docs say `@testing-library/user-event` "simulates events instead of actually triggering them".
- Do not register Sinon, Jest mocks, or other generic mocking libraries.

## Invalid Patterns

- Do not query through `container`, `baseElement` or `querySelector`. Testing Library: "Avoid using `container` to query for elements!"
- Do not render or call `userEvent` in a `beforeEach` or another hook. Keep both inside the test.
- Do not wait with `setTimeout` or a fixed delay. `expect.element` retries until the condition is true.
- Do not mutate module-scope variables without restoring at scope exit — the next test sees the leak.
- Do not hand-roll a `for` loop to run the same test against many inputs — use `test.each(rows)` so Vitest reports each row as its own pass or fail.

## Recipes

### Configure browser mode

```ts title="vitest.config.ts"
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { playwright } from '@vitest/browser-playwright'

export default defineConfig({
  plugins: [react()],
  test: {
    include: ['tests/**/*.test.{ts,tsx}'],
    setupFiles: ['./tests/setup.ts'],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: 'chromium' }],
    },
  },
})
```

```ts title="tests/setup.ts"
import 'vitest-browser-react'
```

### Render, interact and assert

```tsx title="tests/counter.test.tsx"
import { useState } from 'react'
import { expect, test } from 'vitest'
import { render } from 'vitest-browser-react'

test('increments on click', async () => {
  function Counter() {
    const [count, setCount] = useState(0)
    return <button onClick={() => setCount(count + 1)}>Count {count}</button>
  }

  const screen = await render(<Counter />)

  await screen.getByRole('button', { name: 'Count 0' }).click()

  await expect.element(screen.getByRole('button', { name: 'Count 1' })).toBeVisible()
})
```

### Wrap a component in providers

```tsx title="tests/theme.test.tsx"
import { createContext, use, type ReactNode } from 'react'
import { expect, test } from 'vitest'
import { render } from 'vitest-browser-react'

test('reads the theme from the provider', async () => {
  const ThemeContext = createContext('light')

  function ThemeName() {
    return <p>Theme: {use(ThemeContext)}</p>
  }

  function Providers({ children }: { children: ReactNode }) {
    return <ThemeContext value="dark">{children}</ThemeContext>
  }

  const screen = await render(<ThemeName />, { wrapper: Providers })

  await expect.element(screen.getByText('Theme: dark')).toBeVisible()
})
```

### Test a hook

```tsx title="tests/toggle.test.tsx"
import { useState } from 'react'
import { expect, test } from 'vitest'
import { renderHook } from 'vitest-browser-react'

test('starts with the initial value', async () => {
  function useToggle(initial: boolean) {
    const [on, setOn] = useState(initial)
    return { on, toggle: () => setOn(!on) }
  }

  const { result } = await renderHook(() => useToggle(true))

  expect(result.current.on).toBe(true)
})
```

### Fake the server with MSW

```ts title="tests/helpers/msw.ts"
import { test as testBase } from 'vitest'
import { setupWorker } from 'msw/browser'

const worker = setupWorker()

export const test = testBase.extend({
  worker: [
    async ({}, use) => {
      await worker.start()
      await use(worker)
      worker.resetHandlers()
    },
    { auto: true },
  ],
})
```

```tsx title="tests/profile.test.tsx"
import { useEffect, useState } from 'react'
import { expect } from 'vitest'
import { http, HttpResponse } from 'msw/http'
import { render } from 'vitest-browser-react'
import { test } from './helpers/msw.ts'

test('shows the name from the server', async ({ worker }) => {
  worker.use(http.get('/api/me', () => HttpResponse.json({ name: 'Ada' })))

  function Profile() {
    const [name, setName] = useState<string>()
    useEffect(() => {
      fetch('/api/me')
        .then((response) => response.json())
        .then((body: { name: string }) => setName(body.name))
    }, [])
    return <p>{name ?? 'Loading'}</p>
  }

  const screen = await render(<Profile />)

  await expect.element(screen.getByText('Ada')).toBeVisible()
})
```

### Run one test against many rows

```tsx title="tests/buttons.test.tsx"
import { expect, test } from 'vitest'
import { render } from 'vitest-browser-react'

test.each([{ label: 'Save' }, { label: 'Delete' }])(
  'renders the $label button',
  async ({ label }) => {
    const screen = await render(<button>{label}</button>)

    await expect.element(screen.getByRole('button', { name: label })).toBeVisible()
  }
)
```
