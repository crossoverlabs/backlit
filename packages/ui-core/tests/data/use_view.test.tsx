import { http, HttpResponse } from 'msw'
import { expect, onTestFinished, vi } from 'vitest'
import { renderHook } from 'vitest-browser-react'

import { useRouter, useView, useViewAddress } from '../../src/main.ts'
import {
  appManifest,
  BACKLIT_MEDIA_TYPE,
  errorResponse,
  successResponse,
} from '../fixtures/responses.ts'
import { moveClock } from '../helpers/clock.ts'
import { createDataTestProvider } from '../helpers/data_provider.tsx'
import { test } from '../helpers/test.ts'

test('useView gives the state "loading" and no content while the first request runs', async ({
  worker,
}) => {
  const pendingView = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', async () => {
      await pendingView.promise
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  onTestFinished(() => {
    pendingView.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })

  const { result } = await renderHook(() => useView(useViewAddress()), { wrapper: Provider })

  await expect.poll(() => result.current.state).toBe('loading')
  expect(result.current.content).toEqual([])
})

test('useView gives the content of "/backlit/views/invoices/show/42" with the state "ready"', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })

  const { result } = await renderHook(() => useView(useViewAddress()), { wrapper: Provider })

  await expect.poll(() => result.current.state).toBe('ready')
  expect(result.current.content).toEqual([{ kind: 'note', text: 'Invoice 42' }])
  expect(result.current.error).toBeNull()
})

test('useView at the base path "/admin" loads the home view of the manifest', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        { ...appManifest, home: { resource: 'invoices', view: 'index' } },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/views/invoices/index', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'All invoices' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/admin', basePath: '/admin' })

  const { result } = await renderHook(() => useView(useViewAddress()), { wrapper: Provider })

  await expect.poll(() => result.current.content).toEqual([{ kind: 'note', text: 'All invoices' }])
})

test('useView percent-encodes each arg in the path of its request', async ({ worker }) => {
  const requestedPaths: string[] = []
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/:id', ({ request }) => {
      requestedPaths.push(new URL(request.url).pathname)
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice a/b' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/a%2Fb' })

  const { result } = await renderHook(() => useView(useViewAddress()), { wrapper: Provider })

  await expect.poll(() => result.current.content).toEqual([{ kind: 'note', text: 'Invoice a/b' }])
  expect(requestedPaths).toEqual(['/backlit/views/invoices/show/a%2Fb'])
})

test('a navigation gives the state "refreshing" with the old content while the new view loads', async ({
  worker,
}) => {
  const pendingCustomers = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/views/customers/index', async () => {
      await pendingCustomers.promise
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Northwind' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  onTestFinished(() => {
    pendingCustomers.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      view: useView(useViewAddress()),
      navigate: useRouter().useNavigate(),
    }),
    { wrapper: Provider }
  )
  await expect
    .poll(() => result.current.view.content)
    .toEqual([{ kind: 'note', text: 'Invoice 42' }])

  result.current.navigate('/customers/index')

  await expect.poll(() => result.current.view.state).toBe('refreshing')
  expect(result.current.view.content).toEqual([{ kind: 'note', text: 'Invoice 42' }])
})

test('after a navigation, useView gives the content of the new view with the state "ready"', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/views/customers/index', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Northwind' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      view: useView(useViewAddress()),
      navigate: useRouter().useNavigate(),
    }),
    { wrapper: Provider }
  )
  await expect
    .poll(() => result.current.view.content)
    .toEqual([{ kind: 'note', text: 'Invoice 42' }])

  result.current.navigate('/customers/index')

  await expect
    .poll(() => result.current.view.content)
    .toEqual([{ kind: 'note', text: 'Northwind' }])
  expect(result.current.view.state).toBe('ready')
})

test('a navigation before the view loads aborts the request of the left view', async ({
  worker,
}) => {
  const pendingInvoice = Promise.withResolvers<undefined>()
  const invoiceSignals: (AbortSignal | null | undefined)[] = []
  let invoiceRequestCount = 0
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', async () => {
      invoiceRequestCount += 1
      await pendingInvoice.promise
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/views/customers/index', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Northwind' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  onTestFinished(() => {
    pendingInvoice.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    fetch: (input, init) => {
      if (input === '/backlit/views/invoices/show/42') {
        invoiceSignals.push(init?.signal)
      }
      return globalThis.fetch(input, init)
    },
  })
  const { result } = await renderHook(
    () => ({
      view: useView(useViewAddress()),
      navigate: useRouter().useNavigate(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => invoiceRequestCount).toBe(1)

  result.current.navigate('/customers/index')

  await expect
    .poll(() => result.current.view.content)
    .toEqual([{ kind: 'note', text: 'Northwind' }])
  expect(invoiceSignals.map((signal) => signal?.aborted)).toEqual([true])
})

test('an error response with the status 404 and "Invoice not found" gives the state "error" with that status and message', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...errorResponse, status: 404, message: 'Invoice not found' },
        { status: 404, headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })

  const { result } = await renderHook(() => useView(useViewAddress()), { wrapper: Provider })

  await expect.poll(() => result.current.state).toBe('error')
  expect(result.current.error).toEqual({ status: 404, message: 'Invoice not found' })
})

test('a view response of the type "text/html" with the status 502 gives the state "error" with the status 502 and no message', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get(
      '/backlit/views/invoices/show/42',
      () =>
        new HttpResponse('<h1>Bad gateway</h1>', {
          status: 502,
          headers: { 'content-type': 'text/html' },
        })
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })

  const { result } = await renderHook(() => useView(useViewAddress()), { wrapper: Provider })

  await expect.poll(() => result.current.state).toBe('error')
  expect(result.current.error).toEqual({ status: 502 })
})

test('a request that gets no response gives the state "error" with the status 0', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () => HttpResponse.error()),
    http.get('/backlit/views/invoices/show/42', () => HttpResponse.error())
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })

  const { result } = await renderHook(() => useView(useViewAddress()), { wrapper: Provider })

  await expect.poll(() => result.current.state).toBe('error')
  expect(result.current.error).toEqual({ status: 0 })
})

test('a failed view request is not tried again', async ({ worker }) => {
  let requestCount = 0
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () => {
      requestCount += 1
      return new HttpResponse('Bad gateway', {
        status: 502,
        headers: { 'content-type': 'text/html' },
      })
    })
  )
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })

  const { result } = await renderHook(() => useView(useViewAddress()), { wrapper: Provider })
  await expect.poll(() => result.current.state).toBe('error')

  expect(requestCount).toBe(1)
})

test('useView gives slow true when its request runs for 3000ms, and false at 2999ms', async ({
  worker,
}) => {
  const pendingView = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', async () => {
      await pendingView.promise
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
    pendingView.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(() => useView(useViewAddress()), { wrapper: Provider })

  await moveClock(2999)
  expect(result.current.slow).toBe(false)
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.poll(() => result.current.slow).toBe(true)
})

test('useView gives slow false again when its slow request ends', async ({ worker }) => {
  const pendingView = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', async () => {
      await pendingView.promise
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
    pendingView.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(() => useView(useViewAddress()), { wrapper: Provider })
  vi.advanceTimersByTime(3000)
  vi.useRealTimers()
  await expect.poll(() => result.current.slow).toBe(true)

  pendingView.resolve(undefined)

  await expect.poll(() => result.current.state).toBe('ready')
  expect(result.current.slow).toBe(false)
})

test('useView with the address null, outside the base path, sends no request and gives the state "loading"', async ({
  worker,
}) => {
  const requestedPaths: string[] = []
  worker.use(
    http.get('/backlit/manifest', ({ request }) => {
      requestedPaths.push(new URL(request.url).pathname)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.all('/backlit/*', ({ request }) => {
      requestedPaths.push(new URL(request.url).pathname)
      return new HttpResponse(null, { status: 404 })
    })
  )
  const { Provider } = createDataTestProvider({
    initialPath: '/reports/sales/2026',
    basePath: '/admin',
  })

  const { result } = await renderHook(() => useView(useViewAddress()), { wrapper: Provider })

  await expect.poll(() => requestedPaths).toEqual(['/backlit/manifest'])
  expect(result.current.state).toBe('loading')
})

test('useView clears previous view content when the address changes to null', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'zone',
              id: 'invoices.totals:42',
              address: { resource: 'invoices', zone: 'totals', args: ['42'] },
              slots: { content: [] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({
    initialPath: '/admin/invoices/show/42',
    basePath: '/admin',
  })
  const { result, act } = await renderHook(
    () => ({
      view: useView(useViewAddress()),
      navigate: useRouter().useNavigate(),
    }),
    { wrapper: Provider }
  )
  await expect.poll(() => result.current.view.state).toBe('ready')
  expect(result.current.view.content).toHaveLength(1)

  await act(() => {
    result.current.navigate('/outside')
  })

  await expect.poll(() => result.current.view.state).toBe('loading')
  expect(result.current.view.content).toEqual([])
})

test.for([
  { contentType: 'application/vnd.backlit+json; charset=utf-8' },
  { contentType: 'Application/Vnd.Backlit+JSON' },
])(
  'a view response of the type "$contentType" is a Backlit response',
  async ({ contentType }, { worker }) => {
    worker.use(
      http.get('/backlit/manifest', () =>
        HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
      ),
      http.get('/backlit/views/invoices/show/42', () =>
        HttpResponse.json(
          { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42' }] },
          { headers: { 'content-type': contentType } }
        )
      )
    )
    const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })

    const { result } = await renderHook(() => useView(useViewAddress()), { wrapper: Provider })

    await expect.poll(() => result.current.state).toBe('ready')
    expect(result.current.content).toEqual([{ kind: 'note', text: 'Invoice 42' }])
  }
)

test.for([
  {
    description: 'a success response with no content',
    body: { ...successResponse },
  },
  {
    description: 'a redirect response',
    body: {
      backlit: successResponse.backlit,
      type: 'redirect',
      status: 200,
      to: { resource: 'sessions', view: 'create' },
    },
  },
])('a view that gives $description is "ready" with no content', async ({ body }, { worker }) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(body, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/customers/index', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Northwind' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createDataTestProvider({ initialPath: '/customers/index' })
  const { result } = await renderHook(
    () => ({
      view: useView(useViewAddress()),
      navigate: useRouter().useNavigate(),
    }),
    { wrapper: Provider }
  )
  await expect
    .poll(() => result.current.view.content)
    .toEqual([{ kind: 'note', text: 'Northwind' }])

  result.current.navigate('/invoices/show/42')

  await expect.poll(() => result.current.view.content).toEqual([])
  expect(result.current.view.state).toBe('ready')
})

test('useView marks a request as slow at the configured threshold of 500 ms', async ({
  worker,
}) => {
  const pendingView = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', async () => {
      await pendingView.promise
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
    pendingView.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({
    initialPath: '/invoices/show/42',
    slowAfterMilliseconds: 500,
  })
  const { result } = await renderHook(() => useView(useViewAddress()), { wrapper: Provider })

  await moveClock(499)
  expect(result.current.slow).toBe(false)
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  await expect.poll(() => result.current.slow).toBe(true)
})

test('a navigation while the request is slow starts the new request not slow', async ({
  worker,
}) => {
  const pendingInvoice = Promise.withResolvers<undefined>()
  const pendingCustomers = Promise.withResolvers<undefined>()
  let customersRequestCount = 0
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    ),
    http.get('/backlit/views/invoices/show/42', async () => {
      await pendingInvoice.promise
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/views/customers/index', async () => {
      customersRequestCount += 1
      await pendingCustomers.promise
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', text: 'Northwind' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
    pendingInvoice.resolve(undefined)
    pendingCustomers.resolve(undefined)
  })
  const { Provider } = createDataTestProvider({ initialPath: '/invoices/show/42' })
  const { result } = await renderHook(
    () => ({
      view: useView(useViewAddress()),
      navigate: useRouter().useNavigate(),
    }),
    { wrapper: Provider }
  )
  vi.advanceTimersByTime(3000)
  vi.useRealTimers()
  await expect.poll(() => result.current.view.slow).toBe(true)

  result.current.navigate('/customers/index')

  await expect.poll(() => customersRequestCount).toBe(1)
  await expect.poll(() => result.current.view.slow).toBe(false)
})
