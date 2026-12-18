import type { Blocks, ZoneNode } from '@usebacklit/protocol'
import { http, HttpResponse } from 'msw'
import { useState } from 'react'
import { expect, onTestFinished, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import {
  BacklitView,
  Slot,
  useRefresh,
  useRouter,
  useViewState,
  useZoneState,
  type BlockProps,
} from '../src/main.ts'
import {
  appManifest,
  BACKLIT_MEDIA_TYPE,
  errorResponse,
  successResponse,
} from './fixtures/responses.ts'
import { axeViolations } from './helpers/axe.ts'
import { createBacklitTestProvider } from './helpers/backlit_provider.tsx'
import type {} from './helpers/blocks.ts'
import { moveClock } from './helpers/clock.ts'
import { elementBySlot, elementByZoneId } from './helpers/slots.ts'
import { test } from './helpers/test.ts'

test('BacklitView renders the blocks and nested zones of the current location', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        {
          ...successResponse,
          content: [
            { kind: 'note', title: 'Invoice 42' },
            {
              kind: 'zone',
              id: 'invoices.payments:42',
              address: { resource: 'invoices', zone: 'payments', args: ['42'] },
              slots: {
                content: [
                  { kind: 'note', title: 'Paid $0' },
                  {
                    kind: 'zone',
                    id: 'invoices.activity:42',
                    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
                    slots: { content: [{ kind: 'note', title: 'Activity v1' }] },
                  },
                ],
              },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })

  await render(<BacklitView />, { wrapper: Provider })

  await expect.element(page.getByRole('heading', { name: 'Invoice 42' })).toBeVisible()
  await expect.element(page.getByRole('heading', { name: 'Paid $0' })).toBeVisible()
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()
  await manifestRequested.promise
})

test('BacklitView renders no page title heading of its own', async ({ worker }) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })

  await render(<BacklitView />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Invoice 42' })).toBeVisible()

  await expect.element(page.getByRole('heading', { level: 1 })).not.toBeInTheDocument()
  await manifestRequested.promise
})

test('BacklitView renders the manifest home view at "/"', async ({ worker }) => {
  worker.resetHandlers(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        { ...appManifest, home: { resource: 'invoices', view: 'index' } },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/views/invoices/index', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'All invoices' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createBacklitTestProvider({
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })

  await render(<BacklitView />, { wrapper: Provider })

  await expect.element(page.getByRole('heading', { name: 'All invoices' })).toBeVisible()
})

test('BacklitView shows an empty content area with data-state="loading" and no skeleton during first load', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const viewRequested = Promise.withResolvers<undefined>()
  const pendingView = Promise.withResolvers<undefined>()
  onTestFinished(() => {
    pendingView.resolve(undefined)
  })
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', async () => {
      viewRequested.resolve(undefined)
      await pendingView.promise
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })

  await render(<BacklitView />, { wrapper: Provider })

  const view = page.elementLocator(elementBySlot('view'))
  await expect.element(view).toHaveAttribute('data-state', 'loading')
  await expect.element(view).not.toHaveAttribute('aria-busy')
  await expect.element(page.elementLocator(elementBySlot('view-content'))).toBeEmptyDOMElement()
  await expect.element(page.getByRole('status')).not.toBeInTheDocument()
  await Promise.all([manifestRequested.promise, viewRequested.promise])
})

test('BacklitView sets data-state="ready" and omits aria-busy once loaded', async ({ worker }) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })

  await render(<BacklitView />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Invoice 42' })).toBeVisible()

  const view = page.elementLocator(elementBySlot('view'))
  await expect.element(view).toHaveAttribute('data-state', 'ready')
  await expect.element(view).not.toHaveAttribute('aria-busy')
  await manifestRequested.promise
})

test('BacklitView sets data-state="refreshing" and aria-busy="true" while refreshing', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const pendingRefresh = Promise.withResolvers<undefined>()
  onTestFinished(() => {
    pendingRefresh.resolve(undefined)
  })
  const manifestHandler = http.get('/backlit/manifest', () => {
    manifestRequested.resolve(undefined)
    return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
  })
  worker.resetHandlers(
    manifestHandler,
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button type="button" onClick={() => void refresh()}>
          Refresh view
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Invoice 42' })).toBeVisible()
  worker.resetHandlers(
    manifestHandler,
    http.get('/backlit/views/invoices/show/42', async () => {
      await pendingRefresh.promise
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )

  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  const view = page.elementLocator(elementBySlot('view'))
  await expect.element(view).toHaveAttribute('data-state', 'refreshing')
  await expect.element(view).toHaveAttribute('aria-busy', 'true')
  await manifestRequested.promise
})

test('BacklitView keeps the old content visible while refreshing', async ({ worker }) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const pendingRefresh = Promise.withResolvers<undefined>()
  onTestFinished(() => {
    pendingRefresh.resolve(undefined)
  })
  const manifestHandler = http.get('/backlit/manifest', () => {
    manifestRequested.resolve(undefined)
    return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
  })
  worker.resetHandlers(
    manifestHandler,
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button type="button" onClick={() => void refresh()}>
          Refresh view
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Invoice 42' })).toBeVisible()
  worker.resetHandlers(
    manifestHandler,
    http.get('/backlit/views/invoices/show/42', async () => {
      await pendingRefresh.promise
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )

  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  await expect
    .element(page.elementLocator(elementBySlot('view')))
    .toHaveAttribute('data-state', 'refreshing')
  await expect.element(page.getByRole('heading', { name: 'Invoice 42' })).toBeVisible()
  await manifestRequested.promise
})

test('a refreshing zone sets its own data-state="refreshing" and aria-busy="true" while the view stays ready', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const pendingPayments = Promise.withResolvers<undefined>()
  onTestFinished(() => {
    pendingPayments.resolve(undefined)
  })
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.payments:42',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'Paid $0' }] },
  }
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/payments/42', async () => {
      await pendingPayments.promise
      return HttpResponse.json(
        { ...successResponse, content: [paymentsZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button type="button" onClick={() => void refresh({ zones: ['invoices.payments:42'] })}>
          Refresh payments
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Paid $0' })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  const payments = page.elementLocator(elementByZoneId('invoices.payments:42'))
  await expect.element(payments).toHaveAttribute('data-state', 'refreshing')
  await expect.element(payments).toHaveAttribute('aria-busy', 'true')
  await expect
    .element(page.elementLocator(elementBySlot('view')))
    .toHaveAttribute('data-state', 'ready')
  await manifestRequested.promise
})

test('a refreshing zone keeps its old content visible while reloading', async ({ worker }) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const pendingPayments = Promise.withResolvers<undefined>()
  onTestFinished(() => {
    pendingPayments.resolve(undefined)
  })
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.payments:42',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'Paid $0' }] },
  }
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/payments/42', async () => {
      await pendingPayments.promise
      return HttpResponse.json(
        { ...successResponse, content: [paymentsZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button type="button" onClick={() => void refresh({ zones: ['invoices.payments:42'] })}>
          Refresh payments
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Paid $0' })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  await expect
    .element(page.elementLocator(elementByZoneId('invoices.payments:42')))
    .toHaveAttribute('data-state', 'refreshing')
  await expect.element(page.getByRole('heading', { name: 'Paid $0' })).toBeVisible()
  await manifestRequested.promise
})

test('a nested zone keeps its own data-state="ready" and omits aria-busy while its parent zone is refreshing', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const pendingPayments = Promise.withResolvers<undefined>()
  onTestFinished(() => {
    pendingPayments.resolve(undefined)
  })
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.payments:42',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: {
      content: [
        {
          kind: 'zone',
          id: 'invoices.activity:42',
          address: { resource: 'invoices', zone: 'activity', args: ['42'] },
          slots: { content: [{ kind: 'note', title: 'Activity v1' }] },
        },
      ],
    },
  }
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/payments/42', async () => {
      await pendingPayments.promise
      return HttpResponse.json(
        { ...successResponse, content: [paymentsZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button type="button" onClick={() => void refresh({ zones: ['invoices.payments:42'] })}>
          Refresh payments
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  await expect
    .element(page.elementLocator(elementByZoneId('invoices.payments:42')))
    .toHaveAttribute('data-state', 'refreshing')
  const activity = page.elementLocator(elementByZoneId('invoices.activity:42'))
  await expect.element(activity).toHaveAttribute('data-state', 'ready')
  await expect.element(activity).not.toHaveAttribute('aria-busy')
  await manifestRequested.promise
})

test('first-load 404 shows "Page not found", default description, code 404, and "Go to home" link', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/999', () => new HttpResponse(null, { status: 404 }))
  )
  const { Provider } = createBacklitTestProvider({ initialPath: '/invoices/show/999' })

  await render(<BacklitView />, { wrapper: Provider })

  const alert = page.getByRole('alert')
  await expect.element(alert).toBeVisible()
  await expect.element(alert.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  await expect
    .element(
      alert.getByText('The page you asked for does not exist or has moved.', { exact: true })
    )
    .toBeVisible()
  await expect.element(alert.getByText('404', { exact: true })).toBeVisible()
  await expect.element(alert.getByRole('link', { name: 'Go to home' })).toBeVisible()
  await manifestRequested.promise
})

test('clicking "Go to home" on a first-load 404 opens the home view of the manifest', async ({
  worker,
}) => {
  worker.resetHandlers(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        { ...appManifest, home: { resource: 'invoices', view: 'index' } },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/views/invoices/show/999', () => new HttpResponse(null, { status: 404 })),
    http.get('/backlit/views/invoices/index', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'All invoices' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/999',
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<BacklitView />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()

  await userEvent.click(page.getByRole('link', { name: 'Go to home' }))

  await expect.element(page.getByRole('heading', { name: 'All invoices' })).toBeVisible()
})

test.for([{ basePath: '/admin' }, { basePath: '/admin/' }])(
  'first-load 404 under basePath "$basePath" opens the home view when clicking "Go to home"',
  async ({ basePath }, { worker }) => {
    worker.resetHandlers(
      http.get('/backlit/manifest', () =>
        HttpResponse.json(
          { ...appManifest, home: { resource: 'invoices', view: 'index' } },
          { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
        )
      ),
      http.get('/backlit/views/invoices/show/999', () => new HttpResponse(null, { status: 404 })),
      http.get('/backlit/views/invoices/index', () =>
        HttpResponse.json(
          { ...successResponse, content: [{ kind: 'note', title: 'All invoices' }] },
          { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
        )
      )
    )
    const { Provider } = createBacklitTestProvider({
      initialPath: '/admin/invoices/show/999',
      basePath,
      components: { note: ({ node }) => <h2>{node.title}</h2> },
    })

    await render(<BacklitView />, { wrapper: Provider })
    await expect.element(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()

    await userEvent.click(page.getByRole('link', { name: 'Go to home' }))

    await expect.element(page.getByRole('heading', { name: 'All invoices' })).toBeVisible()
  }
)

test.for([
  { basePath: undefined, path: '/invoices/show/999', expectedHref: '/' },
  { basePath: '/admin', path: '/admin/invoices/show/999', expectedHref: '/admin' },
])(
  'first-load 404 falls back to "$expectedHref" when the manifest has not loaded yet',
  async ({ basePath, path, expectedHref }, { worker }) => {
    const manifestRequested = Promise.withResolvers<undefined>()
    const pendingManifest = Promise.withResolvers<undefined>()
    onTestFinished(() => {
      pendingManifest.resolve(undefined)
    })
    worker.resetHandlers(
      http.get('/backlit/manifest', async () => {
        manifestRequested.resolve(undefined)
        await pendingManifest.promise
        return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
      }),
      http.get('/backlit/views/invoices/show/999', () => new HttpResponse(null, { status: 404 }))
    )
    const { Provider } = createBacklitTestProvider({
      initialPath: path,
      ...(basePath === undefined ? {} : { basePath }),
    })

    await render(<BacklitView />, { wrapper: Provider })

    await expect
      .element(page.getByRole('link', { name: 'Go to home' }))
      .toHaveAttribute('href', expectedHref)
    await manifestRequested.promise
  }
)

test('first-load 404 uses the server message in place of the default description', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/999', () =>
      HttpResponse.json(
        { ...errorResponse, status: 404, message: 'Invoice 999 does not exist.' },
        { status: 404, headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createBacklitTestProvider({ initialPath: '/invoices/show/999' })

  await render(<BacklitView />, { wrapper: Provider })

  await expect.element(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  await expect.element(page.getByText('Invoice 999 does not exist.', { exact: true })).toBeVisible()
  await expect
    .element(page.getByText('The page you asked for does not exist or has moved.', { exact: true }))
    .not.toBeInTheDocument()
  await manifestRequested.promise
})

test('first-load 404 falls back to the default description when the server message is empty', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/999', () =>
      HttpResponse.json(
        { ...errorResponse, status: 404, message: '' },
        { status: 404, headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createBacklitTestProvider({ initialPath: '/invoices/show/999' })

  await render(<BacklitView />, { wrapper: Provider })

  await expect
    .element(page.getByText('The page you asked for does not exist or has moved.', { exact: true }))
    .toBeVisible()
  await manifestRequested.promise
})

test('first-load network failure shows "Cannot reach the server", "No response", and "Try again"', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () => HttpResponse.error())
  )
  const { Provider } = createBacklitTestProvider({ initialPath: '/invoices/show/42' })

  await render(<BacklitView />, { wrapper: Provider })

  const alert = page.getByRole('alert')
  await expect
    .element(alert.getByRole('heading', { name: 'Cannot reach the server' }))
    .toBeVisible()
  await expect
    .element(alert.getByText('Check your connection and try again.', { exact: true }))
    .toBeVisible()
  await expect.element(alert.getByText('No response', { exact: true })).toBeVisible()
  await expect.element(alert.getByRole('button', { name: 'Try again' })).toBeVisible()
  await manifestRequested.promise
})

test('clicking "Try again" on a first-load network failure reloads the view', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const manifestHandler = http.get('/backlit/manifest', () => {
    manifestRequested.resolve(undefined)
    return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
  })
  worker.resetHandlers(
    manifestHandler,
    http.get('/backlit/views/invoices/show/42', () => HttpResponse.error())
  )
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<BacklitView />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Cannot reach the server' })).toBeVisible()

  worker.resetHandlers(
    manifestHandler,
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'Invoice 42 restored' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  await userEvent.click(page.getByRole('button', { name: 'Try again' }))

  await expect.element(page.getByRole('heading', { name: 'Invoice 42 restored' })).toBeVisible()
  await expect.element(page.getByRole('alert')).not.toBeInTheDocument()
  await manifestRequested.promise
})

test('first-load 500 shows "This page did not load", default description, code 500, and "Try again"', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(errorResponse, {
        status: 500,
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    )
  )
  const { Provider } = createBacklitTestProvider({ initialPath: '/invoices/show/42' })

  await render(<BacklitView />, { wrapper: Provider })

  const alert = page.getByRole('alert')
  await expect.element(alert.getByRole('heading', { name: 'This page did not load' })).toBeVisible()
  await expect
    .element(alert.getByText('The server returned an unexpected error.', { exact: true }))
    .toBeVisible()
  await expect.element(alert.getByText('500', { exact: true })).toBeVisible()
  await expect.element(alert.getByRole('button', { name: 'Try again' })).toBeVisible()
  await manifestRequested.promise
})

test('clicking "Try again" on a first-load 500 error reloads the view', async ({ worker }) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const manifestHandler = http.get('/backlit/manifest', () => {
    manifestRequested.resolve(undefined)
    return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
  })
  worker.resetHandlers(
    manifestHandler,
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(errorResponse, {
        status: 500,
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    )
  )
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<BacklitView />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'This page did not load' })).toBeVisible()

  worker.resetHandlers(
    manifestHandler,
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'Invoice 42 loaded' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  await userEvent.click(page.getByRole('button', { name: 'Try again' }))

  await expect.element(page.getByRole('heading', { name: 'Invoice 42 loaded' })).toBeVisible()
  await manifestRequested.promise
})

test('first-load 403 uses the server message in place of the default description', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...errorResponse, status: 403, message: 'You cannot view this invoice.' },
        { status: 403, headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createBacklitTestProvider({ initialPath: '/invoices/show/42' })

  await render(<BacklitView />, { wrapper: Provider })

  await expect.element(page.getByRole('heading', { name: 'This page did not load' })).toBeVisible()
  await expect
    .element(page.getByText('You cannot view this invoice.', { exact: true }))
    .toBeVisible()
  await expect.element(page.getByText('403', { exact: true })).toBeVisible()
  await manifestRequested.promise
})

test('first-load 500 falls back to the default description when the server message is empty', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...errorResponse, status: 500, message: '' },
        { status: 500, headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createBacklitTestProvider({ initialPath: '/invoices/show/42' })

  await render(<BacklitView />, { wrapper: Provider })

  await expect
    .element(page.getByText('The server returned an unexpected error.', { exact: true }))
    .toBeVisible()
  await manifestRequested.promise
})

test('navigating from a loaded view to a 404 view shows the full-area "Page not found" error', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/index', () =>
      HttpResponse.json(
        {
          ...successResponse,
          content: [
            { kind: 'note', title: 'All invoices' },
            { kind: 'navLink', label: 'Missing invoice', to: '/invoices/show/999' },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/views/invoices/show/999', () => new HttpResponse(null, { status: 404 }))
  )
  function NavLink({ node }: BlockProps<Blocks['navLink']>) {
    const { Link } = useRouter()
    return <Link to={node.to}>{node.label}</Link>
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/index',
    components: {
      note: ({ node }) => <h2>{node.title}</h2>,
      navLink: NavLink,
    },
  })
  await render(<BacklitView />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'All invoices' })).toBeVisible()

  await userEvent.click(page.getByRole('link', { name: 'Missing invoice' }))

  await expect.element(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  await expect.element(page.getByRole('heading', { name: 'All invoices' })).not.toBeInTheDocument()
  await manifestRequested.promise
})

test('a failed view refresh keeps old content, sets data-state="error", and shows one alert with no HTTP status', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const manifestHandler = http.get('/backlit/manifest', () => {
    manifestRequested.resolve(undefined)
    return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
  })
  worker.resetHandlers(
    manifestHandler,
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button type="button" onClick={() => void refresh()}>
          Refresh view
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Invoice 42' })).toBeVisible()
  worker.resetHandlers(
    manifestHandler,
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...errorResponse, status: 502 },
        { status: 502, headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )

  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  const alert = page.getByRole('alert')
  await expect.element(alert).toBeVisible()
  await expect.element(alert.getByText('This page did not refresh.', { exact: true })).toBeVisible()
  await expect
    .element(alert.getByText('It shows the data from before.', { exact: true }))
    .toBeVisible()
  await expect.element(alert.getByText('502')).not.toBeInTheDocument()
  await expect.element(page.getByRole('heading', { name: 'Invoice 42' })).toBeVisible()
  await expect
    .element(page.elementLocator(elementBySlot('view')))
    .toHaveAttribute('data-state', 'error')
  await manifestRequested.promise
})

test('clicking "Try again" on a failed view refresh alert reloads the view and clears the alert', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const manifestHandler = http.get('/backlit/manifest', () => {
    manifestRequested.resolve(undefined)
    return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
  })
  worker.resetHandlers(
    manifestHandler,
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button type="button" onClick={() => void refresh()}>
          Refresh view
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Invoice 42' })).toBeVisible()
  worker.resetHandlers(
    manifestHandler,
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...errorResponse, status: 502 },
        { status: 502, headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))
  await expect.element(page.getByRole('alert')).toBeVisible()

  worker.resetHandlers(
    manifestHandler,
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'Invoice 42 refreshed' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  await userEvent.click(page.getByRole('button', { name: 'Try again' }))

  await expect.element(page.getByRole('heading', { name: 'Invoice 42 refreshed' })).toBeVisible()
  await expect.element(page.getByRole('alert')).not.toBeInTheDocument()
  await manifestRequested.promise
})

test('a failed nested zone keeps its old content and data-state="error" and shows one singular alert with no HTTP status', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.activity:42',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'Activity v1' }] },
  }
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'zone',
              id: 'invoices.payments:42',
              address: { resource: 'invoices', zone: 'payments', args: ['42'] },
              slots: { content: [activityZone] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/activity/42', () =>
      HttpResponse.json(errorResponse, {
        status: 500,
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    )
  )
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button type="button" onClick={() => void refresh({ zones: ['invoices.activity:42'] })}>
          Refresh activity
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))

  const alert = page.getByRole('alert')
  await expect.element(alert).toBeVisible()
  await expect
    .element(alert.getByText('Part of this page did not refresh.', { exact: true }))
    .toBeVisible()
  await expect
    .element(alert.getByText('It shows the data from before.', { exact: true }))
    .toBeVisible()
  await expect.element(alert.getByText('500')).not.toBeInTheDocument()
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()
  await expect
    .element(page.elementLocator(elementByZoneId('invoices.activity:42')))
    .toHaveAttribute('data-state', 'error')
  await manifestRequested.promise
})

test('clicking "Try again" on a single failed zone alert reloads only that zone', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const retryRequests: string[] = []
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.activity:42',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'Activity v1' }] },
  }
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [activityZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/activity/42', () =>
      HttpResponse.json(errorResponse, {
        status: 500,
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    )
  )
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button type="button" onClick={() => void refresh({ zones: ['invoices.activity:42'] })}>
          Refresh activity
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()
  await manifestRequested.promise
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await expect.element(page.getByRole('alert')).toBeVisible()

  worker.resetHandlers(
    http.get('/backlit/*', ({ request }) => {
      retryRequests.push(new URL(request.url).pathname)
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              ...activityZone,
              slots: { content: [{ kind: 'note', title: 'Activity recovered' }] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  await userEvent.click(page.getByRole('button', { name: 'Try again' }))

  await expect.element(page.getByRole('heading', { name: 'Activity recovered' })).toBeVisible()
  await expect.element(page.getByRole('alert')).not.toBeInTheDocument()
  expect(retryRequests).toEqual(['/backlit/zones/invoices/activity/42'])
})

test('two failed zones show one alert with their count and keep data-state="error"', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.activity:42',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'Activity v1' }] },
  }
  const notesZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.notes:42',
    address: { resource: 'invoices', zone: 'notes', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'Notes v1' }] },
  }
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [activityZone, notesZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/activity/42', () =>
      HttpResponse.json(errorResponse, {
        status: 500,
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    ),
    http.get('/backlit/zones/invoices/notes/42', () =>
      HttpResponse.json(
        { ...errorResponse, status: 503 },
        { status: 503, headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button type="button" onClick={() => void refresh({ zones: ['invoices.activity:42'] })}>
          Refresh activity
        </button>
        <button type="button" onClick={() => void refresh({ zones: ['invoices.notes:42'] })}>
          Refresh notes
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await userEvent.click(page.getByRole('button', { name: 'Refresh notes' }))

  const alert = page.getByRole('alert')
  await expect.element(alert).toBeVisible()
  await expect
    .element(alert.getByText('2 parts of this page did not refresh.', { exact: true }))
    .toBeVisible()
  await expect
    .element(alert.getByText('It shows the data from before.', { exact: true }))
    .toBeVisible()
  await expect
    .element(page.elementLocator(elementByZoneId('invoices.activity:42')))
    .toHaveAttribute('data-state', 'error')
  await expect
    .element(page.elementLocator(elementByZoneId('invoices.notes:42')))
    .toHaveAttribute('data-state', 'error')
  await manifestRequested.promise
})

test('clicking "Try again" with two failed zones reloads only those two failed zones', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const retryRequests: string[] = []
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.activity:42',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'Activity v1' }] },
  }
  const notesZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.notes:42',
    address: { resource: 'invoices', zone: 'notes', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'Notes v1' }] },
  }
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [activityZone, notesZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/activity/42', () =>
      HttpResponse.json(errorResponse, {
        status: 500,
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    ),
    http.get('/backlit/zones/invoices/notes/42', () =>
      HttpResponse.json(
        { ...errorResponse, status: 503 },
        { status: 503, headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button type="button" onClick={() => void refresh({ zones: ['invoices.activity:42'] })}>
          Refresh activity
        </button>
        <button type="button" onClick={() => void refresh({ zones: ['invoices.notes:42'] })}>
          Refresh notes
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()
  await manifestRequested.promise
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await userEvent.click(page.getByRole('button', { name: 'Refresh notes' }))
  await expect
    .element(
      page.getByRole('alert').getByText('2 parts of this page did not refresh.', { exact: true })
    )
    .toBeVisible()

  worker.resetHandlers(
    http.get('/backlit/zones/invoices/activity/42', ({ request }) => {
      retryRequests.push(new URL(request.url).pathname)
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            { ...activityZone, slots: { content: [{ kind: 'note', title: 'Activity v2' }] } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/notes/42', ({ request }) => {
      retryRequests.push(new URL(request.url).pathname)
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...notesZone, slots: { content: [{ kind: 'note', title: 'Notes v2' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/views/invoices/show/42', ({ request }) => {
      retryRequests.push(new URL(request.url).pathname)
      return HttpResponse.json(
        { ...successResponse, content: [activityZone, notesZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  await userEvent.click(page.getByRole('button', { name: 'Try again' }))

  await expect.element(page.getByRole('heading', { name: 'Activity v2' })).toBeVisible()
  await expect.element(page.getByRole('heading', { name: 'Notes v2' })).toBeVisible()
  await expect.element(page.getByRole('alert')).not.toBeInTheDocument()
  expect(retryRequests.toSorted()).toEqual([
    '/backlit/zones/invoices/activity/42',
    '/backlit/zones/invoices/notes/42',
  ])
})

test('a failed view refresh replaces a failed zone alert with "This page did not refresh."', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const notesZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.notes:42',
    address: { resource: 'invoices', zone: 'notes', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'Notes v1' }] },
  }
  const manifestHandler = http.get('/backlit/manifest', () => {
    manifestRequested.resolve(undefined)
    return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
  })
  const notesErrorHandler = http.get('/backlit/zones/invoices/notes/42', () =>
    HttpResponse.json(errorResponse, {
      status: 500,
      headers: { 'content-type': BACKLIT_MEDIA_TYPE },
    })
  )
  worker.resetHandlers(
    manifestHandler,
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [notesZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    notesErrorHandler
  )
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button type="button" onClick={() => void refresh({ zones: ['invoices.notes:42'] })}>
          Refresh notes
        </button>
        <button type="button" onClick={() => void refresh()}>
          Refresh view
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Notes v1' })).toBeVisible()
  await userEvent.click(page.getByRole('button', { name: 'Refresh notes' }))
  await expect
    .element(
      page.getByRole('alert').getByText('Part of this page did not refresh.', { exact: true })
    )
    .toBeVisible()

  worker.resetHandlers(
    manifestHandler,
    notesErrorHandler,
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(errorResponse, {
        status: 500,
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    )
  )
  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  const alert = page.getByRole('alert')
  await expect.element(alert).toBeVisible()
  await expect.element(alert.getByText('This page did not refresh.', { exact: true })).toBeVisible()
  await expect
    .element(page.getByText('Part of this page did not refresh.', { exact: true }))
    .not.toBeInTheDocument()
  await manifestRequested.promise
})

test('clicking "Try again" when both a zone and the view failed reloads only the view', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const retryRequests: string[] = []
  const notesZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.notes:42',
    address: { resource: 'invoices', zone: 'notes', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'Notes v1' }] },
  }
  const manifestHandler = http.get('/backlit/manifest', () => {
    manifestRequested.resolve(undefined)
    return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
  })
  const notesErrorHandler = http.get('/backlit/zones/invoices/notes/42', () =>
    HttpResponse.json(errorResponse, {
      status: 500,
      headers: { 'content-type': BACKLIT_MEDIA_TYPE },
    })
  )
  worker.resetHandlers(
    manifestHandler,
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [notesZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    notesErrorHandler
  )
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button type="button" onClick={() => void refresh({ zones: ['invoices.notes:42'] })}>
          Refresh notes
        </button>
        <button type="button" onClick={() => void refresh()}>
          Refresh view
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Notes v1' })).toBeVisible()
  await manifestRequested.promise
  await userEvent.click(page.getByRole('button', { name: 'Refresh notes' }))
  await expect
    .element(
      page.getByRole('alert').getByText('Part of this page did not refresh.', { exact: true })
    )
    .toBeVisible()
  worker.resetHandlers(
    manifestHandler,
    notesErrorHandler,
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(errorResponse, {
        status: 500,
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    )
  )
  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))
  const alert = page.getByRole('alert')
  await expect.element(alert).toBeVisible()
  await expect.element(alert.getByText('This page did not refresh.', { exact: true })).toBeVisible()

  worker.resetHandlers(
    http.get('/backlit/*', ({ request }) => {
      retryRequests.push(new URL(request.url).pathname)
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'Invoice 42 restored' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  await userEvent.click(alert.getByRole('button', { name: 'Try again' }))

  await expect.element(page.getByRole('heading', { name: 'Invoice 42 restored' })).toBeVisible()
  expect(retryRequests).toEqual(['/backlit/views/invoices/show/42'])
})

test('blocks and zones keep their DOM nodes and unsaved text when the alert appears', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.activity:42',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'Activity v1' }] },
  }
  const notesZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.notes:42',
    address: { resource: 'invoices', zone: 'notes', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'Notes v1' }] },
  }
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        {
          ...successResponse,
          content: [
            { kind: 'editor', label: 'Customer', initialValue: 'Northwind' },
            activityZone,
            notesZone,
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/activity/42', () =>
      HttpResponse.json(errorResponse, {
        status: 500,
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    ),
    http.get('/backlit/zones/invoices/notes/42', () =>
      HttpResponse.json(errorResponse, {
        status: 500,
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    )
  )
  function Editor({ node }: BlockProps<Blocks['editor']>) {
    const [value, setValue] = useState(node.initialValue)
    return (
      <label>
        {node.label}
        <input
          type="text"
          value={value}
          onChange={(event) => {
            setValue(event.target.value)
          }}
        />
      </label>
    )
  }
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button type="button" onClick={() => void refresh({ zones: ['invoices.activity:42'] })}>
          Refresh activity
        </button>
        <button type="button" onClick={() => void refresh({ zones: ['invoices.notes:42'] })}>
          Refresh notes
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: ({ node }) => <h2>{node.title}</h2>, editor: Editor },
  })
  await render(<Page />, { wrapper: Provider })
  const customer = page.getByLabelText('Customer')
  await expect.element(customer).toBeVisible()
  await userEvent.clear(customer)
  await userEvent.type(customer, 'Typed, not saved')
  const inputElementBefore = customer.element()
  const activityNodeBefore = elementByZoneId('invoices.activity:42')
  const notesNodeBefore = elementByZoneId('invoices.notes:42')

  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await userEvent.click(page.getByRole('button', { name: 'Refresh notes' }))
  await expect
    .element(
      page.getByRole('alert').getByText('2 parts of this page did not refresh.', { exact: true })
    )
    .toBeVisible()

  expect(customer.element()).toBe(inputElementBefore)
  expect(elementByZoneId('invoices.activity:42')).toBe(activityNodeBefore)
  expect(elementByZoneId('invoices.notes:42')).toBe(notesNodeBefore)
  await expect.element(customer).toHaveValue('Typed, not saved')
  await manifestRequested.promise
})

test('blocks and zones keep their DOM nodes, unsaved text, and focus when the alert disappears', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const pendingActivity = Promise.withResolvers<undefined>()
  const pendingNotes = Promise.withResolvers<undefined>()
  onTestFinished(() => {
    pendingActivity.resolve(undefined)
    pendingNotes.resolve(undefined)
  })
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.activity:42',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'Activity v1' }] },
  }
  const notesZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.notes:42',
    address: { resource: 'invoices', zone: 'notes', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'Notes v1' }] },
  }
  const manifestHandler = http.get('/backlit/manifest', () => {
    manifestRequested.resolve(undefined)
    return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
  })
  const viewHandler = http.get('/backlit/views/invoices/show/42', () =>
    HttpResponse.json(
      {
        ...successResponse,
        content: [
          { kind: 'editor', label: 'Customer', initialValue: 'Northwind' },
          activityZone,
          notesZone,
        ],
      },
      { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
    )
  )
  worker.resetHandlers(
    manifestHandler,
    viewHandler,
    http.get('/backlit/zones/invoices/activity/42', () =>
      HttpResponse.json(errorResponse, {
        status: 500,
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    ),
    http.get('/backlit/zones/invoices/notes/42', () =>
      HttpResponse.json(errorResponse, {
        status: 500,
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    )
  )
  function Editor({ node }: BlockProps<Blocks['editor']>) {
    const [value, setValue] = useState(node.initialValue)
    return (
      <label>
        {node.label}
        <input
          type="text"
          value={value}
          onChange={(event) => {
            setValue(event.target.value)
          }}
        />
      </label>
    )
  }
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button type="button" onClick={() => void refresh({ zones: ['invoices.activity:42'] })}>
          Refresh activity
        </button>
        <button type="button" onClick={() => void refresh({ zones: ['invoices.notes:42'] })}>
          Refresh notes
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: ({ node }) => <h2>{node.title}</h2>, editor: Editor },
  })
  await render(<Page />, { wrapper: Provider })
  const customer = page.getByLabelText('Customer')
  await expect.element(customer).toBeVisible()
  await userEvent.clear(customer)
  await userEvent.type(customer, 'Typed, not saved')
  const inputElementBefore = customer.element()
  const activityNodeBefore = elementByZoneId('invoices.activity:42')
  const notesNodeBefore = elementByZoneId('invoices.notes:42')

  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await userEvent.click(page.getByRole('button', { name: 'Refresh notes' }))
  await expect
    .element(
      page.getByRole('alert').getByText('2 parts of this page did not refresh.', { exact: true })
    )
    .toBeVisible()

  worker.resetHandlers(
    manifestHandler,
    viewHandler,
    http.get('/backlit/zones/invoices/activity/42', async () => {
      await pendingActivity.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            { ...activityZone, slots: { content: [{ kind: 'note', title: 'Activity v2' }] } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/invoices/notes/42', async () => {
      await pendingNotes.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [{ ...notesZone, slots: { content: [{ kind: 'note', title: 'Notes v2' }] } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  await userEvent.click(page.getByRole('button', { name: 'Try again' }))
  await userEvent.click(customer)
  await expect.element(customer).toHaveFocus()

  pendingActivity.resolve(undefined)
  pendingNotes.resolve(undefined)
  await expect.element(page.getByRole('heading', { name: 'Activity v2' })).toBeVisible()
  await expect.element(page.getByRole('alert')).not.toBeInTheDocument()

  expect(customer.element()).toBe(inputElementBefore)
  expect(elementByZoneId('invoices.activity:42')).toBe(activityNodeBefore)
  expect(elementByZoneId('invoices.notes:42')).toBe(notesNodeBefore)
  await expect.element(customer).toHaveValue('Typed, not saved')
  await expect.element(customer).toHaveFocus()
  await manifestRequested.promise
})

test('BacklitView does not remount blocks when the view content refreshes', async ({ worker }) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const manifestHandler = http.get('/backlit/manifest', () => {
    manifestRequested.resolve(undefined)
    return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
  })
  worker.resetHandlers(
    manifestHandler,
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        {
          ...successResponse,
          content: [
            { kind: 'note', title: 'Version 1' },
            { kind: 'editor', label: 'Customer', initialValue: 'Northwind' },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  function Editor({ node }: BlockProps<Blocks['editor']>) {
    const [value, setValue] = useState(node.initialValue)
    return (
      <label>
        {node.label}
        <input
          type="text"
          value={value}
          onChange={(event) => {
            setValue(event.target.value)
          }}
        />
      </label>
    )
  }
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button type="button" onClick={() => void refresh()}>
          Refresh view
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: ({ node }) => <h2>{node.title}</h2>, editor: Editor },
  })
  await render(<Page />, { wrapper: Provider })
  const customer = page.getByLabelText('Customer')
  await expect.element(customer).toBeVisible()
  await userEvent.clear(customer)
  await userEvent.type(customer, 'Unsaved draft')
  const inputNodeBefore = customer.element()

  worker.resetHandlers(
    manifestHandler,
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        {
          ...successResponse,
          content: [
            { kind: 'note', title: 'Version 2' },
            { kind: 'editor', label: 'Customer', initialValue: 'Server value' },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  await expect.element(page.getByRole('heading', { name: 'Version 2' })).toBeVisible()
  expect(customer.element()).toBe(inputNodeBefore)
  await expect.element(customer).toHaveValue('Unsaved draft')
  await manifestRequested.promise
})

test('the initial load shows "This page is taking longer than usual" with role="status" at the configured threshold', async ({
  worker,
}) => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
  const manifestRequested = Promise.withResolvers<undefined>()
  const viewRequested = Promise.withResolvers<undefined>()
  const pendingView = Promise.withResolvers<undefined>()
  onTestFinished(() => {
    pendingView.resolve(undefined)
    vi.useRealTimers()
  })
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', async () => {
      viewRequested.resolve(undefined)
      await pendingView.promise
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    slowAfterMilliseconds: 1000,
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<BacklitView />, { wrapper: Provider })
  await Promise.all([manifestRequested.promise, viewRequested.promise])

  await moveClock(999)
  // beacon-allow ui/testing.md: fake timers are active before the +1 ms step; expect.element would retry on failure while the fake clock is active (decision 0072)
  expect(page.getByRole('status').query()).toBeNull()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  const status = page.getByRole('status')
  await expect.element(status).toBeVisible()
  await expect.element(status).toHaveTextContent('This page is taking longer than usual')
})

test('a slow view refresh shows "This page is taking longer than usual" over the kept content', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const refreshRequested = Promise.withResolvers<undefined>()
  const pendingRefresh = Promise.withResolvers<undefined>()
  let refreshStartedAt = 0
  onTestFinished(() => {
    pendingRefresh.resolve(undefined)
    vi.useRealTimers()
  })
  const manifestHandler = http.get('/backlit/manifest', () => {
    manifestRequested.resolve(undefined)
    return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
  })
  worker.resetHandlers(
    manifestHandler,
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- vi.useFakeTimers is a Vitest timer API, not a React hook
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button
          type="button"
          onClick={() => {
            refreshStartedAt = Date.now()
            void refresh()
          }}
        >
          Refresh view
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    slowAfterMilliseconds: 1000,
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Invoice 42' })).toBeVisible()
  await manifestRequested.promise
  worker.resetHandlers(
    manifestHandler,
    http.get('/backlit/views/invoices/show/42', async () => {
      refreshRequested.resolve(undefined)
      await pendingRefresh.promise
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })

  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))
  await refreshRequested.promise

  await moveClock(refreshStartedAt + 1000 - Date.now() - 1)
  // beacon-allow ui/testing.md: fake timers are active before the +1 ms step; expect.element would retry on failure while the fake clock is active (decision 0072)
  expect(page.getByRole('status').query()).toBeNull()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  const status = page.getByRole('status')
  await expect.element(status).toBeVisible()
  await expect.element(status).toHaveTextContent('This page is taking longer than usual')
  await expect.element(page.getByRole('heading', { name: 'Invoice 42' })).toBeVisible()
})

test('a slow nested zone refresh shows "Part of this page is taking longer than usual" with role="status"', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const refreshRequested = Promise.withResolvers<undefined>()
  const pendingRefresh = Promise.withResolvers<undefined>()
  let refreshStartedAt = 0
  onTestFinished(() => {
    pendingRefresh.resolve(undefined)
    vi.useRealTimers()
  })
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.activity:42',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'Activity v1' }] },
  }
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'zone',
              id: 'invoices.payments:42',
              address: { resource: 'invoices', zone: 'payments', args: ['42'] },
              slots: { content: [activityZone] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/activity/42', async () => {
      refreshRequested.resolve(undefined)
      await pendingRefresh.promise
      return HttpResponse.json(
        { ...successResponse, content: [activityZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- vi.useFakeTimers is a Vitest timer API, not a React hook
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button
          type="button"
          onClick={() => {
            refreshStartedAt = Date.now()
            void refresh({ zones: ['invoices.activity:42'] })
          }}
        >
          Refresh activity
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    slowAfterMilliseconds: 1000,
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()
  await manifestRequested.promise
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })

  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await refreshRequested.promise

  await moveClock(refreshStartedAt + 1000 - Date.now() - 1)
  // beacon-allow ui/testing.md: fake timers are active before the +1 ms step; expect.element would retry on failure while the fake clock is active (decision 0072)
  expect(page.getByRole('status').query()).toBeNull()
  vi.advanceTimersByTime(1)
  vi.useRealTimers()

  const status = page.getByRole('status')
  await expect.element(status).toBeVisible()
  await expect.element(status).toHaveTextContent('Part of this page is taking longer than usual')
})

test('a slow view status takes precedence over a slow zone status', async ({ worker }) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const viewRefreshRequested = Promise.withResolvers<undefined>()
  const zoneRefreshRequested = Promise.withResolvers<undefined>()
  const pendingView = Promise.withResolvers<undefined>()
  const pendingZone = Promise.withResolvers<undefined>()
  onTestFinished(() => {
    pendingView.resolve(undefined)
    pendingZone.resolve(undefined)
    vi.useRealTimers()
  })
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.activity:42',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'Activity v1' }] },
  }
  const manifestHandler = http.get('/backlit/manifest', () => {
    manifestRequested.resolve(undefined)
    return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
  })
  const activityHandler = http.get('/backlit/zones/invoices/activity/42', async () => {
    zoneRefreshRequested.resolve(undefined)
    await pendingZone.promise
    return HttpResponse.json(
      { ...successResponse, content: [activityZone] },
      { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
    )
  })
  worker.resetHandlers(
    manifestHandler,
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [activityZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    activityHandler
  )
  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- vi.useFakeTimers is a Vitest timer API, not a React hook
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button type="button" onClick={() => void refresh()}>
          Refresh view
        </button>
        <button type="button" onClick={() => void refresh({ zones: ['invoices.activity:42'] })}>
          Refresh activity
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    slowAfterMilliseconds: 1000,
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()
  await manifestRequested.promise
  worker.resetHandlers(
    manifestHandler,
    activityHandler,
    http.get('/backlit/views/invoices/show/42', async () => {
      viewRefreshRequested.resolve(undefined)
      await pendingView.promise
      return HttpResponse.json(
        { ...successResponse, content: [activityZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  vi.useFakeTimers()

  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))
  await viewRefreshRequested.promise
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await zoneRefreshRequested.promise
  await moveClock(1000)
  vi.useRealTimers()

  await expect
    .element(page.getByRole('status'))
    .toHaveTextContent('This page is taking longer than usual')
})

test('a zone refresh alert wins over a slow zone status', async ({ worker }) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const activityRequested = Promise.withResolvers<undefined>()
  const pendingActivity = Promise.withResolvers<undefined>()
  onTestFinished(() => {
    pendingActivity.resolve(undefined)
    vi.useRealTimers()
  })
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.activity:42',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'Activity v1' }] },
  }
  const notesZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.notes:42',
    address: { resource: 'invoices', zone: 'notes', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'Notes v1' }] },
  }
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [activityZone, notesZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/notes/42', () =>
      HttpResponse.json(errorResponse, {
        status: 500,
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    ),
    http.get('/backlit/zones/invoices/activity/42', async () => {
      activityRequested.resolve(undefined)
      await pendingActivity.promise
      return HttpResponse.json(
        { ...successResponse, content: [activityZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- vi.useFakeTimers is a Vitest timer API, not a React hook
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button type="button" onClick={() => void refresh({ zones: ['invoices.notes:42'] })}>
          Refresh notes
        </button>
        <button type="button" onClick={() => void refresh({ zones: ['invoices.activity:42'] })}>
          Refresh activity
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    slowAfterMilliseconds: 1000,
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()
  await manifestRequested.promise
  await userEvent.click(page.getByRole('button', { name: 'Refresh notes' }))
  await expect
    .element(
      page.getByRole('alert').getByText('Part of this page did not refresh.', { exact: true })
    )
    .toBeVisible()

  vi.useFakeTimers()
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await activityRequested.promise
  await moveClock(1000)
  vi.useRealTimers()

  await expect
    .element(
      page.getByRole('alert').getByText('Part of this page did not refresh.', { exact: true })
    )
    .toBeVisible()
  await expect.element(page.getByRole('status')).not.toBeInTheDocument()
})

test('a zone refresh alert wins over a slow view refresh status', async ({ worker }) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const viewRefreshRequested = Promise.withResolvers<undefined>()
  const pendingView = Promise.withResolvers<undefined>()
  onTestFinished(() => {
    pendingView.resolve(undefined)
    vi.useRealTimers()
  })
  const notesZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.notes:42',
    address: { resource: 'invoices', zone: 'notes', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'Notes v1' }] },
  }
  const manifestHandler = http.get('/backlit/manifest', () => {
    manifestRequested.resolve(undefined)
    return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
  })
  const notesErrorHandler = http.get('/backlit/zones/invoices/notes/42', () =>
    HttpResponse.json(errorResponse, {
      status: 500,
      headers: { 'content-type': BACKLIT_MEDIA_TYPE },
    })
  )
  worker.resetHandlers(
    manifestHandler,
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [notesZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    notesErrorHandler
  )
  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- vi.useFakeTimers is a Vitest timer API, not a React hook
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button type="button" onClick={() => void refresh({ zones: ['invoices.notes:42'] })}>
          Refresh notes
        </button>
        <button type="button" onClick={() => void refresh()}>
          Refresh view
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    slowAfterMilliseconds: 1000,
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Notes v1' })).toBeVisible()
  await manifestRequested.promise
  await userEvent.click(page.getByRole('button', { name: 'Refresh notes' }))
  await expect
    .element(
      page.getByRole('alert').getByText('Part of this page did not refresh.', { exact: true })
    )
    .toBeVisible()

  worker.resetHandlers(
    manifestHandler,
    notesErrorHandler,
    http.get('/backlit/views/invoices/show/42', async () => {
      viewRefreshRequested.resolve(undefined)
      await pendingView.promise
      return HttpResponse.json(
        { ...successResponse, content: [notesZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  vi.useFakeTimers()
  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))
  await viewRefreshRequested.promise
  await moveClock(1000)
  vi.useRealTimers()

  await expect
    .element(
      page.getByRole('alert').getByText('Part of this page did not refresh.', { exact: true })
    )
    .toBeVisible()
  await expect.element(page.getByRole('status')).not.toBeInTheDocument()
})

test('a block outside any zone reads useViewState() and receives null from useZoneState()', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const pendingRefresh = Promise.withResolvers<undefined>()
  onTestFinished(() => {
    pendingRefresh.resolve(undefined)
  })
  const manifestHandler = http.get('/backlit/manifest', () => {
    manifestRequested.resolve(undefined)
    return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
  })
  worker.resetHandlers(
    manifestHandler,
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'page' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  function StatusBlock({ node }: BlockProps<Blocks['note']>) {
    const viewState = useViewState()
    const zoneState = useZoneState()
    return (
      <div>
        <p>
          {node.title} view: {viewState}
        </p>
        <p>
          {node.title} zone: {zoneState === null ? 'none' : zoneState}
        </p>
      </div>
    )
  }
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button type="button" onClick={() => void refresh()}>
          Refresh view
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: StatusBlock },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByText('page view: ready', { exact: true })).toBeVisible()
  await expect.element(page.getByText('page zone: none', { exact: true })).toBeVisible()

  worker.resetHandlers(
    manifestHandler,
    http.get('/backlit/views/invoices/show/42', async () => {
      await pendingRefresh.promise
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'page' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  await expect.element(page.getByText('page view: refreshing', { exact: true })).toBeVisible()
  await expect.element(page.getByText('page zone: none', { exact: true })).toBeVisible()
  await manifestRequested.promise
})

test('useZoneState gives "refreshing" to a nested zone when its parent zone is refreshing', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const pendingPayments = Promise.withResolvers<undefined>()
  onTestFinished(() => {
    pendingPayments.resolve(undefined)
  })
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.payments:42',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: {
      content: [
        { kind: 'note', title: 'payments' },
        {
          kind: 'zone',
          id: 'invoices.activity:42',
          address: { resource: 'invoices', zone: 'activity', args: ['42'] },
          slots: { content: [{ kind: 'note', title: 'activity' }] },
        },
      ],
    },
  }
  const notesZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.notes:42',
    address: { resource: 'invoices', zone: 'notes', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'notes' }] },
  }
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsZone, notesZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/payments/42', async () => {
      await pendingPayments.promise
      return HttpResponse.json(
        { ...successResponse, content: [paymentsZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  function ZoneStatus({ node }: BlockProps<Blocks['note']>) {
    const zoneState = useZoneState()
    return (
      <p>
        {node.title} zone: {zoneState === null ? 'none' : zoneState}
      </p>
    )
  }
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button type="button" onClick={() => void refresh({ zones: ['invoices.payments:42'] })}>
          Refresh payments
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: ZoneStatus },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByText('payments zone: ready', { exact: true })).toBeVisible()
  await expect.element(page.getByText('activity zone: ready', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  await expect.element(page.getByText('payments zone: refreshing', { exact: true })).toBeVisible()
  await expect.element(page.getByText('activity zone: refreshing', { exact: true })).toBeVisible()
  await expect.element(page.getByText('notes zone: ready', { exact: true })).toBeVisible()
  await manifestRequested.promise
})

test('useZoneState gives "refreshing" to zones when the parent view is refreshing', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const pendingRefresh = Promise.withResolvers<undefined>()
  onTestFinished(() => {
    pendingRefresh.resolve(undefined)
  })
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.payments:42',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: {
      content: [
        { kind: 'note', title: 'payments' },
        {
          kind: 'zone',
          id: 'invoices.activity:42',
          address: { resource: 'invoices', zone: 'activity', args: ['42'] },
          slots: { content: [{ kind: 'note', title: 'activity' }] },
        },
      ],
    },
  }
  const manifestHandler = http.get('/backlit/manifest', () => {
    manifestRequested.resolve(undefined)
    return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
  })
  worker.resetHandlers(
    manifestHandler,
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  function ZoneStatus({ node }: BlockProps<Blocks['note']>) {
    const zoneState = useZoneState()
    return (
      <p>
        {node.title} zone: {zoneState === null ? 'none' : zoneState}
      </p>
    )
  }
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button type="button" onClick={() => void refresh()}>
          Refresh view
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: ZoneStatus },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByText('activity zone: ready', { exact: true })).toBeVisible()

  worker.resetHandlers(
    manifestHandler,
    http.get('/backlit/views/invoices/show/42', async () => {
      await pendingRefresh.promise
      return HttpResponse.json(
        { ...successResponse, content: [paymentsZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  await expect.element(page.getByText('payments zone: refreshing', { exact: true })).toBeVisible()
  await expect.element(page.getByText('activity zone: refreshing', { exact: true })).toBeVisible()
  await manifestRequested.promise
})

test('useZoneState gives "refreshing" only to the nested zone when only the nested zone refreshes', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const pendingActivity = Promise.withResolvers<undefined>()
  onTestFinished(() => {
    pendingActivity.resolve(undefined)
  })
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.activity:42',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'activity' }] },
  }
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.payments:42',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'payments' }, activityZone] },
  }
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/activity/42', async () => {
      await pendingActivity.promise
      return HttpResponse.json(
        { ...successResponse, content: [activityZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  function ZoneStatus({ node }: BlockProps<Blocks['note']>) {
    const zoneState = useZoneState()
    return (
      <p>
        {node.title} zone: {zoneState === null ? 'none' : zoneState}
      </p>
    )
  }
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button type="button" onClick={() => void refresh({ zones: ['invoices.activity:42'] })}>
          Refresh activity
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: ZoneStatus },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByText('activity zone: ready', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))

  await expect.element(page.getByText('payments zone: ready', { exact: true })).toBeVisible()
  await expect.element(page.getByText('activity zone: refreshing', { exact: true })).toBeVisible()
  await manifestRequested.promise
})

test('useZoneState gives "error" only to the failed zone while its parent stays "ready"', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.activity:42',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'activity' }] },
  }
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.payments:42',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'payments' }, activityZone] },
  }
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/activity/42', () =>
      HttpResponse.json(errorResponse, {
        status: 500,
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    )
  )
  function ZoneStatus({ node }: BlockProps<Blocks['note']>) {
    const zoneState = useZoneState()
    return (
      <p>
        {node.title} zone: {zoneState === null ? 'none' : zoneState}
      </p>
    )
  }
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button type="button" onClick={() => void refresh({ zones: ['invoices.activity:42'] })}>
          Refresh activity
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: ZoneStatus },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByText('activity zone: ready', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))

  await expect.element(page.getByText('payments zone: ready', { exact: true })).toBeVisible()
  await expect.element(page.getByText('activity zone: error', { exact: true })).toBeVisible()
  await manifestRequested.promise
})

test('useZoneState does not propagate "error" from a failed parent zone to a healthy nested zone', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.payments:42',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: {
      content: [
        { kind: 'note', title: 'payments' },
        {
          kind: 'zone',
          id: 'invoices.activity:42',
          address: { resource: 'invoices', zone: 'activity', args: ['42'] },
          slots: { content: [{ kind: 'note', title: 'activity' }] },
        },
      ],
    },
  }
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/payments/42', () =>
      HttpResponse.json(errorResponse, {
        status: 500,
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    )
  )
  function ZoneStatus({ node }: BlockProps<Blocks['note']>) {
    const zoneState = useZoneState()
    return (
      <p>
        {node.title} zone: {zoneState === null ? 'none' : zoneState}
      </p>
    )
  }
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button type="button" onClick={() => void refresh({ zones: ['invoices.payments:42'] })}>
          Refresh payments
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: ZoneStatus },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByText('activity zone: ready', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  await expect.element(page.getByText('payments zone: error', { exact: true })).toBeVisible()
  await expect.element(page.getByText('activity zone: ready', { exact: true })).toBeVisible()
  await manifestRequested.promise
})

test('useZoneState does not propagate "error" from a failed view refresh to healthy zones', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const paymentsZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.payments:42',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: {
      content: [
        { kind: 'note', title: 'payments' },
        {
          kind: 'zone',
          id: 'invoices.activity:42',
          address: { resource: 'invoices', zone: 'activity', args: ['42'] },
          slots: { content: [{ kind: 'note', title: 'activity' }] },
        },
      ],
    },
  }
  const manifestHandler = http.get('/backlit/manifest', () => {
    manifestRequested.resolve(undefined)
    return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
  })
  worker.resetHandlers(
    manifestHandler,
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'page' }, paymentsZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  function StatusBlock({ node }: BlockProps<Blocks['note']>) {
    const viewState = useViewState()
    const zoneState = useZoneState()
    return (
      <div>
        <p>
          {node.title} view: {viewState}
        </p>
        <p>
          {node.title} zone: {zoneState === null ? 'none' : zoneState}
        </p>
      </div>
    )
  }
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button type="button" onClick={() => void refresh()}>
          Refresh view
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: StatusBlock },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByText('activity zone: ready', { exact: true })).toBeVisible()
  worker.resetHandlers(
    manifestHandler,
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(errorResponse, {
        status: 500,
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    )
  )

  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  await expect.element(page.getByText('page view: error', { exact: true })).toBeVisible()
  await expect.element(page.getByText('payments zone: ready', { exact: true })).toBeVisible()
  await expect.element(page.getByText('activity zone: ready', { exact: true })).toBeVisible()
  await manifestRequested.promise
})

test('useViewState defaults to "ready" and useZoneState defaults to null outside BacklitView', async () => {
  function StatusBlock({ node }: BlockProps<Blocks['note']>) {
    const viewState = useViewState()
    const zoneState = useZoneState()
    return (
      <div>
        <p>
          {node.title} view: {viewState}
        </p>
        <p>
          {node.title} zone: {zoneState === null ? 'none' : zoneState}
        </p>
      </div>
    )
  }
  const { Provider } = createBacklitTestProvider({ components: { note: StatusBlock } })

  await render(<Slot nodes={[{ kind: 'note', title: 'standalone' }]} />, {
    wrapper: Provider,
  })

  await expect.element(page.getByText('standalone view: ready', { exact: true })).toBeVisible()
  await expect.element(page.getByText('standalone zone: none', { exact: true })).toBeVisible()
})

test('ready BacklitView has no axe-core violations', async ({ worker }) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        {
          ...successResponse,
          content: [
            { kind: 'note', title: 'Invoice 42' },
            { kind: 'editor', label: 'Customer', initialValue: 'Northwind' },
            {
              kind: 'zone',
              id: 'invoices.activity:42',
              address: { resource: 'invoices', zone: 'activity', args: ['42'] },
              slots: { content: [{ kind: 'note', title: 'Activity v1' }] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  function Editor({ node }: BlockProps<Blocks['editor']>) {
    const [value, setValue] = useState(node.initialValue)
    return (
      <label>
        {node.label}
        <input
          type="text"
          value={value}
          onChange={(event) => {
            setValue(event.target.value)
          }}
        />
      </label>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: ({ node }) => <h2>{node.title}</h2>, editor: Editor },
  })
  await render(<BacklitView />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()

  expect(await axeViolations()).toEqual([])
  await manifestRequested.promise
})

test.for([
  {
    label: '404',
    handler: http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...errorResponse, status: 404 },
        { status: 404, headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
  },
  {
    label: '500',
    handler: http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(errorResponse, {
        status: 500,
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    ),
  },
  {
    label: 'offline',
    handler: http.get('/backlit/views/invoices/show/42', () => HttpResponse.error()),
  },
])('first-load $label error state has no axe-core violations', async ({ handler }, { worker }) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    handler
  )
  const { Provider } = createBacklitTestProvider({ initialPath: '/invoices/show/42' })
  await render(<BacklitView />, { wrapper: Provider })
  await expect.element(page.getByRole('alert')).toBeVisible()

  expect(await axeViolations()).toEqual([])
  await manifestRequested.promise
})

test('floating refresh alert over server content has no axe-core violations', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'zone',
              id: 'invoices.activity:42',
              address: { resource: 'invoices', zone: 'activity', args: ['42'] },
              slots: { content: [{ kind: 'note', title: 'Activity v1' }] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/activity/42', () =>
      HttpResponse.json(errorResponse, {
        status: 500,
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    )
  )
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button type="button" onClick={() => void refresh({ zones: ['invoices.activity:42'] })}>
          Refresh activity
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await expect.element(page.getByRole('alert')).toBeVisible()

  expect(await axeViolations()).toEqual([])
  await manifestRequested.promise
})

test('first-load slow status has no axe-core violations', async ({ worker }) => {
  vi.useFakeTimers()
  const manifestRequested = Promise.withResolvers<undefined>()
  const viewRequested = Promise.withResolvers<undefined>()
  const pendingView = Promise.withResolvers<undefined>()
  onTestFinished(() => {
    pendingView.resolve(undefined)
    vi.useRealTimers()
  })
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', async () => {
      viewRequested.resolve(undefined)
      await pendingView.promise
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'Invoice 42' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    slowAfterMilliseconds: 1000,
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<BacklitView />, { wrapper: Provider })
  await Promise.all([manifestRequested.promise, viewRequested.promise])
  await moveClock(1000)
  vi.useRealTimers()
  await expect.element(page.getByRole('status')).toBeVisible()

  expect(await axeViolations()).toEqual([])
})

test('floating slow status over server content has no axe-core violations', async ({ worker }) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const activityRequested = Promise.withResolvers<undefined>()
  const pendingActivity = Promise.withResolvers<undefined>()
  onTestFinished(() => {
    pendingActivity.resolve(undefined)
    vi.useRealTimers()
  })
  const activityZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.activity:42',
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'Activity v1' }] },
  }
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [activityZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/activity/42', async () => {
      activityRequested.resolve(undefined)
      await pendingActivity.promise
      return HttpResponse.json(
        { ...successResponse, content: [activityZone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  // oxlint-disable-next-line @eslint-react/no-nested-component-definitions -- vi.useFakeTimers is a Vitest timer API, not a React hook
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button type="button" onClick={() => void refresh({ zones: ['invoices.activity:42'] })}>
          Refresh activity
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    slowAfterMilliseconds: 1000,
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()
  await manifestRequested.promise
  vi.useFakeTimers()
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await activityRequested.promise
  await moveClock(1000)
  vi.useRealTimers()
  await expect.element(page.getByRole('status')).toBeVisible()

  expect(await axeViolations()).toEqual([])
})
