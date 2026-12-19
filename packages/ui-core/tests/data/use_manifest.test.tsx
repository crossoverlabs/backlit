import { focusManager } from '@tanstack/react-query'
import { http, HttpResponse } from 'msw'
import { expect, onTestFinished, vi } from 'vitest'
import { renderHook } from 'vitest-browser-react'

import {
  DataProvider,
  E_MISSING_DATA_PROVIDER,
  useHomePath,
  useManifest,
  useView,
} from '../../src/main.ts'
import {
  appManifest,
  BACKLIT_MEDIA_TYPE,
  errorResponse,
  successResponse,
} from '../fixtures/responses.ts'
import { moveClock } from '../helpers/clock.ts'
import { createDataTestProvider } from '../helpers/data_provider.tsx'
import { test } from '../helpers/test.ts'

test('useManifest gives the state "loading" and no manifest while its request runs', async ({
  worker,
}) => {
  const pendingManifest = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', async () => {
      await pendingManifest.promise
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    })
  )
  onTestFinished(() => {
    pendingManifest.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({ initialPath: '/' })

  const { result } = await renderHook(() => useManifest(), { wrapper: Provider })

  await expect.poll(() => result.current.state).toBe('loading')
  expect(result.current.manifest).toBeNull()
})

test('useManifest gives the manifest "Acme admin" from "/backlit/manifest" with the state "ready"', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        { ...appManifest, title: 'Acme admin' },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/' })

  const { result } = await renderHook(() => useManifest(), { wrapper: Provider })

  await expect.poll(() => result.current.state).toBe('ready')
  expect(result.current.manifest?.title).toBe('Acme admin')
  expect(result.current.error).toBeNull()
})

test('useManifest passes an AbortSignal to fetch', async ({ worker }) => {
  const signals: (AbortSignal | null | undefined)[] = []
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    )
  )
  const { Provider } = createDataTestProvider({
    initialPath: '/',
    fetch: (input, init) => {
      signals.push(init?.signal)
      return globalThis.fetch(input, init)
    },
  })

  await renderHook(() => useManifest(), { wrapper: Provider })

  await expect.poll(() => signals.map((signal) => signal instanceof AbortSignal)).toEqual([true])
})

test('an error response with the status 404 and "No manifest" gives the state "error" with that status and message', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        { ...errorResponse, status: 404, message: 'No manifest' },
        { status: 404, headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/' })

  const { result } = await renderHook(() => useManifest(), { wrapper: Provider })

  await expect.poll(() => result.current.state).toBe('error')
  expect(result.current.error).toEqual({ status: 404, message: 'No manifest' })
})

test('a manifest response of the type "text/html" with the status 502 gives the state "error" with the status 502 and no message', async ({
  worker,
}) => {
  worker.use(
    http.get(
      '/backlit/manifest',
      () =>
        new HttpResponse('<h1>Bad gateway</h1>', {
          status: 502,
          headers: { 'content-type': 'text/html' },
        })
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/' })

  const { result } = await renderHook(() => useManifest(), { wrapper: Provider })

  await expect.poll(() => result.current.state).toBe('error')
  expect(result.current.error).toEqual({ status: 502 })
})

test('a failed manifest request is not tried again', async ({ worker }) => {
  const requestedPaths: string[] = []
  worker.use(
    http.get('/backlit/manifest', ({ request }) => {
      requestedPaths.push(new URL(request.url).pathname)
      return new HttpResponse('Bad gateway', {
        status: 502,
        headers: { 'content-type': 'text/html' },
      })
    })
  )
  const { Provider } = createDataTestProvider({ initialPath: '/' })

  const { result } = await renderHook(() => useManifest(), { wrapper: Provider })
  await expect.poll(() => result.current.state).toBe('error')

  expect(requestedPaths).toEqual(['/backlit/manifest'])
})

test('a stale view does not load again when the window gets focus', async ({ worker }) => {
  const requestedPaths: string[] = []
  worker.use(
    http.get('/backlit/views/invoices/index', ({ request }) => {
      requestedPaths.push(new URL(request.url).pathname)
      return HttpResponse.json(
        { ...successResponse, content: [] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createDataTestProvider({ initialPath: '/' })
  const { result } = await renderHook(() => useView({ resource: 'invoices', view: 'index' }), {
    wrapper: Provider,
  })
  await expect.poll(() => result.current.state).toBe('ready')
  onTestFinished(() => {
    focusManager.setFocused(undefined)
  })

  // beacon-allow ui-design-tests: the browser of the tests cannot take the focus away from its page and give it back, so the test tells TanStack Query that the window lost the focus and got it again, as its listener of the window does.
  focusManager.setFocused(false)
  focusManager.setFocused(true)
  await Promise.resolve()
  await new Promise<void>((resolve) => queueMicrotask(resolve))

  expect(requestedPaths).toEqual(['/backlit/views/invoices/index'])
})

test('a malformed or primitive Backlit JSON body reports the HTTP status instead of status 0', async ({
  worker,
}) => {
  worker.use(
    http.get(
      '/backlit/manifest',
      () =>
        new HttpResponse('', {
          status: 502,
          headers: { 'content-type': BACKLIT_MEDIA_TYPE },
        })
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/' })

  const { result } = await renderHook(() => useManifest(), { wrapper: Provider })

  await expect.poll(() => result.current.state).toBe('error')
  expect(result.current.error).toEqual({ status: 502 })
})

test('DataProvider strips trailing slashes from endpoint', async ({ worker }) => {
  const requestedPaths: string[] = []
  worker.use(
    http.get('/backlit/manifest', ({ request }) => {
      requestedPaths.push(new URL(request.url).pathname)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    })
  )

  const { result } = await renderHook(() => useManifest(), {
    wrapper: ({ children }) => (
      <DataProvider endpoint="/backlit/" fetch={globalThis.fetch}>
        {children}
      </DataProvider>
    ),
  })

  await expect.poll(() => result.current.state).toBe('ready')
  expect(requestedPaths).toEqual(['/backlit/manifest'])
})

test('useHomePath returns the manifest home path under basePath', async ({ worker }) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/admin', basePath: '/admin/' })

  const { result } = await renderHook(() => useHomePath(), { wrapper: Provider })

  await expect.poll(() => result.current).toBe('/admin/invoices/index')
})

test('useManifest gives slow true when its request runs for 3000ms, and false at 2999ms', async ({
  worker,
}) => {
  const pendingManifest = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', async () => {
      await pendingManifest.promise
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    })
  )
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
    pendingManifest.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({ initialPath: '/' })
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
