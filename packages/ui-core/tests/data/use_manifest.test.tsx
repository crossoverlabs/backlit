import { focusManager } from '@tanstack/react-query'
import { expect, onTestFinished, test, vi } from 'vitest'
import { renderHook } from 'vitest-browser-react'

import { E_MISSING_DATA_PROVIDER, useManifest } from '../../src/main.ts'
import { moveClock } from '../helpers/clock.ts'
import { createDataTestProvider } from '../helpers/data_provider.tsx'
import { createManifestResponse, createTestServer, errorResponse } from '../helpers/test_server.ts'

test('useManifest gives the state "loading" and no manifest while its request runs', async () => {
  const server = createTestServer({ '/backlit/manifest': createManifestResponse() })
  server.delayResponses('/backlit/manifest')
  const { Provider } = createDataTestProvider({ initialPath: '/', fetch: server.fetch })

  const { result } = await renderHook(() => useManifest(), { wrapper: Provider })

  await expect.poll(() => result.current.state).toBe('loading')
  expect(result.current.manifest).toBeNull()
})

test('useManifest gives the manifest "Acme admin" from "/backlit/manifest" with the state "ready"', async () => {
  const server = createTestServer({
    '/backlit/manifest': createManifestResponse({ title: 'Acme admin' }),
  })
  const { Provider } = createDataTestProvider({ initialPath: '/', fetch: server.fetch })

  const { result } = await renderHook(() => useManifest(), { wrapper: Provider })

  await expect.poll(() => result.current.state).toBe('ready')
  expect(result.current.manifest?.title).toBe('Acme admin')
  expect(result.current.error).toBeNull()
})

test('useManifest passes an AbortSignal to fetch', async () => {
  const server = createTestServer({ '/backlit/manifest': createManifestResponse() })
  const { Provider } = createDataTestProvider({ initialPath: '/', fetch: server.fetch })

  await renderHook(() => useManifest(), { wrapper: Provider })

  await expect
    .poll(() => server.recordedRequests.map((request) => request.signal instanceof AbortSignal))
    .toEqual([true])
})

test('an error response with the status 404 and "No manifest" gives the state "error" with that status and message', async () => {
  const server = createTestServer({
    '/backlit/manifest': errorResponse(404, 'No manifest'),
  })
  const { Provider } = createDataTestProvider({ initialPath: '/', fetch: server.fetch })

  const { result } = await renderHook(() => useManifest(), { wrapper: Provider })

  await expect.poll(() => result.current.state).toBe('error')
  expect(result.current.error).toEqual({ status: 404, message: 'No manifest' })
})

test('a manifest response of the type "text/html" with the status 502 gives the state "error" with the status 502 and no message', async () => {
  const server = createTestServer({
    '/backlit/manifest': { status: 502, contentType: 'text/html', body: '<h1>Bad gateway</h1>' },
  })
  const { Provider } = createDataTestProvider({ initialPath: '/', fetch: server.fetch })

  const { result } = await renderHook(() => useManifest(), { wrapper: Provider })

  await expect.poll(() => result.current.state).toBe('error')
  expect(result.current.error).toEqual({ status: 502 })
})

test('a failed manifest request is not tried again', async () => {
  const server = createTestServer({
    '/backlit/manifest': { status: 502, contentType: 'text/html', body: 'Bad gateway' },
  })
  const { Provider } = createDataTestProvider({ initialPath: '/', fetch: server.fetch })

  const { result } = await renderHook(() => useManifest(), { wrapper: Provider })
  await expect.poll(() => result.current.state).toBe('error')

  expect(server.recordedRequests.map((request) => request.url)).toEqual(['/backlit/manifest'])
})

test('the manifest does not load again when the window gets focus', async () => {
  const server = createTestServer({ '/backlit/manifest': createManifestResponse() })
  const { Provider } = createDataTestProvider({ initialPath: '/', fetch: server.fetch })
  const { result } = await renderHook(() => useManifest(), { wrapper: Provider })
  await expect.poll(() => result.current.state).toBe('ready')
  onTestFinished(() => {
    focusManager.setFocused(undefined)
  })

  // beacon-allow ui-design-tests: the browser of the tests cannot take the focus away from its page and give it back, so the test tells TanStack Query that the window lost the focus and got it again, as its listener of the window does.
  focusManager.setFocused(false)
  focusManager.setFocused(true)

  expect(server.recordedRequests.map((request) => request.url)).toEqual(['/backlit/manifest'])
})

test('useManifest gives slow true when its request runs for 3000ms, and false at 2999ms', async () => {
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  const server = createTestServer({ '/backlit/manifest': createManifestResponse() })
  server.delayResponses('/backlit/manifest')
  const { Provider } = createDataTestProvider({ initialPath: '/', fetch: server.fetch })
  const { result } = await renderHook(() => useManifest(), { wrapper: Provider })

  await moveClock(2999)
  expect(result.current.slow).toBe(false)
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.poll(() => result.current.slow).toBe(true)
})

test('useManifest outside a DataProvider throws E_MISSING_DATA_PROVIDER', async () => {
  const rendering = renderHook(() => useManifest())

  await expect(rendering).rejects.toThrow(E_MISSING_DATA_PROVIDER)
  await expect(rendering).rejects.toMatchObject({ code: 'E_MISSING_DATA_PROVIDER' })
})
