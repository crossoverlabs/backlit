import { focusManager } from '@tanstack/react-query'
import { expect, onTestFinished, test, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { E_MISSING_DATA_PROVIDER } from '../../src/main.ts'
import { moveClock } from '../helpers/clock.ts'
import {
  createDataTestProvider,
  createTestServer,
  MANIFEST_RESPONSE,
  ManifestProbe,
} from '../helpers/data.tsx'

test('useManifest gives the state "loading" and no manifest while its request runs', async () => {
  const server = createTestServer({ '/backlit/manifest': MANIFEST_RESPONSE })
  server.delayResponses('/backlit/manifest')
  const { Provider } = createDataTestProvider('/', server)

  await render(<ManifestProbe />, { wrapper: Provider })

  await expect.element(page.getByText('manifest state: loading', { exact: true })).toBeVisible()
  await expect.element(page.getByText('manifest: none', { exact: true })).toBeVisible()
})

test('useManifest gives the manifest "Acme admin" from "/backlit/manifest" with the state "ready"', async () => {
  const server = createTestServer({ '/backlit/manifest': MANIFEST_RESPONSE })
  const { Provider } = createDataTestProvider('/', server)

  await render(<ManifestProbe />, { wrapper: Provider })

  await expect.element(page.getByText('manifest: Acme admin', { exact: true })).toBeVisible()
  await expect.element(page.getByText('manifest state: ready', { exact: true })).toBeVisible()
  await expect.element(page.getByText('manifest error: null', { exact: true })).toBeVisible()
})

test('useManifest passes an AbortSignal to fetch', async () => {
  const server = createTestServer({ '/backlit/manifest': MANIFEST_RESPONSE })
  const { Provider } = createDataTestProvider('/', server)

  await render(<ManifestProbe />, { wrapper: Provider })

  await expect
    .poll(() => server.recordedRequests.map((request) => request.signal instanceof AbortSignal))
    .toEqual([true])
})

test('an error response with the status 404 and "No manifest" gives the state "error" with that status and message', async () => {
  const server = createTestServer({
    '/backlit/manifest': {
      status: 404,
      body: { backlit: '0.4.0', type: 'error', status: 404, message: 'No manifest' },
    },
  })
  const { Provider } = createDataTestProvider('/', server)

  await render(<ManifestProbe />, { wrapper: Provider })

  await expect.element(page.getByText('manifest state: error', { exact: true })).toBeVisible()
  await expect
    .element(
      page.getByText('manifest error: {"status":404,"message":"No manifest"}', { exact: true })
    )
    .toBeVisible()
})

test('a manifest response of the type "text/html" with the status 502 gives the state "error" with the status 502 and no message', async () => {
  const server = createTestServer({
    '/backlit/manifest': { status: 502, contentType: 'text/html', body: '<h1>Bad gateway</h1>' },
  })
  const { Provider } = createDataTestProvider('/', server)

  await render(<ManifestProbe />, { wrapper: Provider })

  await expect.element(page.getByText('manifest state: error', { exact: true })).toBeVisible()
  await expect
    .element(page.getByText('manifest error: {"status":502}', { exact: true }))
    .toBeVisible()
})

test('a failed manifest request is not tried again', async () => {
  const server = createTestServer({
    '/backlit/manifest': { status: 502, contentType: 'text/html', body: 'Bad gateway' },
  })
  const { Provider } = createDataTestProvider('/', server)

  await render(<ManifestProbe />, { wrapper: Provider })
  await expect.element(page.getByText('manifest state: error', { exact: true })).toBeVisible()

  expect(server.recordedRequests.map((request) => request.url)).toEqual(['/backlit/manifest'])
})

test('the manifest does not load again when the window gets focus', async () => {
  const server = createTestServer({ '/backlit/manifest': MANIFEST_RESPONSE })
  const { Provider } = createDataTestProvider('/', server)
  await render(<ManifestProbe />, { wrapper: Provider })
  await expect.element(page.getByText('manifest state: ready', { exact: true })).toBeVisible()
  onTestFinished(() => {
    focusManager.setFocused(undefined)
  })

  // beacon-allow ui-design-tests: the browser of the tests cannot take the focus away from its page and give it back, so the test tells TanStack Query that the window lost the focus and got it again, as its listener of the window does.
  focusManager.setFocused(false)
  focusManager.setFocused(true)

  await expect.element(page.getByText('manifest state: ready', { exact: true })).toBeVisible()
  expect(server.recordedRequests.map((request) => request.url)).toEqual(['/backlit/manifest'])
})

test('useManifest gives slow "yes" when its request runs for 3000ms, and "no" at 2999ms', async () => {
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  const server = createTestServer({ '/backlit/manifest': MANIFEST_RESPONSE })
  server.delayResponses('/backlit/manifest')
  const { Provider } = createDataTestProvider('/', server)
  await render(<ManifestProbe />, { wrapper: Provider })

  await moveClock(2999)
  await expect.element(page.getByText('manifest slow: no', { exact: true })).toBeVisible()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.element(page.getByText('manifest slow: yes', { exact: true })).toBeVisible()
})

test('useManifest outside a DataProvider throws E_MISSING_DATA_PROVIDER', async () => {
  const rendering = render(<ManifestProbe />)

  await expect(rendering).rejects.toThrow(E_MISSING_DATA_PROVIDER)
  await expect(rendering).rejects.toMatchObject({ code: 'E_MISSING_DATA_PROVIDER' })
})
