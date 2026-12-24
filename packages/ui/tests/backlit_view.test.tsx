import type { Blocks, EmbedNode } from '@usebacklit/protocol'
import { http, HttpResponse } from 'msw'
import { useState } from 'react'
import { expect, onTestFinished } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import {
  BacklitView,
  Slot,
  useCurrentZone,
  useRefresh,
  useRequestState,
  useRouter,
  type BlockProps,
  type CurrentZone,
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
import { elementBySlot, elementByZone, elementsByZone } from './helpers/slots.ts'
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
              kind: 'embed',
              id: 'payments',
              zone: {
                kind: 'zone',
                address: { resource: 'invoices', zone: 'payments', args: ['42'] },
                slots: {
                  content: [
                    { kind: 'note', title: 'Paid $0' },
                    {
                      kind: 'embed',
                      id: 'activity',
                      zone: {
                        kind: 'zone',
                        address: { resource: 'invoices', zone: 'activity', args: ['42'] },
                        slots: { content: [{ kind: 'note', title: 'Activity v1' }] },
                      },
                    },
                  ],
                },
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
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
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
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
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
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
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
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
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
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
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
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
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
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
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
  const paymentsEmbed: EmbedNode = {
    kind: 'embed',
    id: 'payments',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'payments', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Paid $0' }] },
    },
  }
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsEmbed] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/payments/42', async () => {
      await pendingPayments.promise
      return HttpResponse.json(
        { ...successResponse, content: [paymentsEmbed.zone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button
          type="button"
          onClick={() =>
            void refresh({ zones: [{ resource: 'invoices', zone: 'payments', args: ['42'] }] })
          }
        >
          Refresh payments
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Paid $0' })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  const payments = page.elementLocator(elementByZone('invoices.payments'))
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
  const paymentsEmbed: EmbedNode = {
    kind: 'embed',
    id: 'payments',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'payments', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Paid $0' }] },
    },
  }
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsEmbed] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/payments/42', async () => {
      await pendingPayments.promise
      return HttpResponse.json(
        { ...successResponse, content: [paymentsEmbed.zone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button
          type="button"
          onClick={() =>
            void refresh({ zones: [{ resource: 'invoices', zone: 'payments', args: ['42'] }] })
          }
        >
          Refresh payments
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Paid $0' })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  await expect
    .element(page.elementLocator(elementByZone('invoices.payments')))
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
  const paymentsEmbed: EmbedNode = {
    kind: 'embed',
    id: 'payments',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'payments', args: ['42'] },
      slots: {
        content: [
          {
            kind: 'embed',
            id: 'activity',
            zone: {
              kind: 'zone',
              address: { resource: 'invoices', zone: 'activity', args: ['42'] },
              slots: { content: [{ kind: 'note', title: 'Activity v1' }] },
            },
          },
        ],
      },
    },
  }
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsEmbed] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/payments/42', async () => {
      await pendingPayments.promise
      return HttpResponse.json(
        { ...successResponse, content: [paymentsEmbed.zone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button
          type="button"
          onClick={() =>
            void refresh({ zones: [{ resource: 'invoices', zone: 'payments', args: ['42'] }] })
          }
        >
          Refresh payments
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  await expect
    .element(page.elementLocator(elementByZone('invoices.payments')))
    .toHaveAttribute('data-state', 'refreshing')
  const activity = page.elementLocator(elementByZone('invoices.activity'))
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
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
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
      blocks: { note: ({ node }) => <h2>{node.title}</h2> },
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
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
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
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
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
    blocks: {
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
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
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

test('a failed view refresh shows the server error message in the alert description', async ({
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
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Invoice 42' })).toBeVisible()
  worker.resetHandlers(
    manifestHandler,
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...errorResponse, status: 503, message: 'Billing service is temporarily offline.' },
        { status: 503, headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )

  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  const alert = page.getByRole('alert')
  await expect.element(alert).toBeVisible()
  await expect.element(alert.getByText('This page did not refresh.', { exact: true })).toBeVisible()
  await expect
    .element(alert.getByText('Billing service is temporarily offline.', { exact: true }))
    .toBeVisible()
  await expect.element(page.getByRole('heading', { name: 'Invoice 42' })).toBeVisible()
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
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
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
  const activityEmbed: EmbedNode = {
    kind: 'embed',
    id: 'activity',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'activity', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Activity v1' }] },
    },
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
              kind: 'embed',
              id: 'payments',
              zone: {
                kind: 'zone',
                address: { resource: 'invoices', zone: 'payments', args: ['42'] },
                slots: { content: [activityEmbed] },
              },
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
        <button
          type="button"
          onClick={() =>
            void refresh({ zones: [{ resource: 'invoices', zone: 'activity', args: ['42'] }] })
          }
        >
          Refresh activity
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))

  const alert = page.getByRole('alert')
  await expect.element(alert).toBeVisible()
  await expect
    .element(alert.getByText('This section did not refresh.', { exact: true }))
    .toBeVisible()
  await expect
    .element(alert.getByText('It shows the data from before.', { exact: true }))
    .toBeVisible()
  await expect.element(alert.getByText('500')).not.toBeInTheDocument()
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()
  await expect
    .element(page.elementLocator(elementByZone('invoices.activity')))
    .toHaveAttribute('data-state', 'error')
  await manifestRequested.promise
})

test('a failed zone refresh shows the server error message in the alert description', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const activityEmbed: EmbedNode = {
    kind: 'embed',
    id: 'activity',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'activity', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Activity v1' }] },
    },
  }
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [activityEmbed] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/activity/42', () =>
      HttpResponse.json(
        { ...errorResponse, status: 503, message: 'Payments feed is unavailable.' },
        { status: 503, headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button
          type="button"
          onClick={() =>
            void refresh({ zones: [{ resource: 'invoices', zone: 'activity', args: ['42'] }] })
          }
        >
          Refresh activity
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))

  const alert = page.getByRole('alert')
  await expect.element(alert).toBeVisible()
  await expect
    .element(alert.getByText('This section did not refresh.', { exact: true }))
    .toBeVisible()
  await expect
    .element(alert.getByText('Payments feed is unavailable.', { exact: true }))
    .toBeVisible()
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()
  await manifestRequested.promise
})

test('clicking "Try again" on a single failed zone alert reloads only that zone', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const retryRequests: string[] = []
  const activityEmbed: EmbedNode = {
    kind: 'embed',
    id: 'activity',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'activity', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Activity v1' }] },
    },
  }
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [activityEmbed] },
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
        <button
          type="button"
          onClick={() =>
            void refresh({ zones: [{ resource: 'invoices', zone: 'activity', args: ['42'] }] })
          }
        >
          Refresh activity
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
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
              ...activityEmbed.zone,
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

test('two failed zones each show their own alert and retrying one reloads only that zone', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const retryRequests: string[] = []
  const activityEmbed: EmbedNode = {
    kind: 'embed',
    id: 'activity',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'activity', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Activity v1' }] },
    },
  }
  const notesEmbed: EmbedNode = {
    kind: 'embed',
    id: 'notes',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'notes', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Notes v1' }] },
    },
  }
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [activityEmbed, notesEmbed] },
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
        <button
          type="button"
          onClick={() =>
            void refresh({ zones: [{ resource: 'invoices', zone: 'activity', args: ['42'] }] })
          }
        >
          Refresh activity
        </button>
        <button
          type="button"
          onClick={() =>
            void refresh({ zones: [{ resource: 'invoices', zone: 'notes', args: ['42'] }] })
          }
        >
          Refresh notes
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()
  await manifestRequested.promise
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await userEvent.click(page.getByRole('button', { name: 'Refresh notes' }))
  await expect
    .poll(() => elementByZone('invoices.activity').getAttribute('data-state'))
    .toBe('error')
  await expect.poll(() => elementByZone('invoices.notes').getAttribute('data-state')).toBe('error')
  await expect.poll(() => page.getByRole('alert').elements().length).toBe(2)

  worker.resetHandlers(
    http.get('/backlit/zones/invoices/activity/42', ({ request }) => {
      retryRequests.push(new URL(request.url).pathname)
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'zone',
              address: { resource: 'invoices', zone: 'activity', args: ['42'] },
              slots: { content: [{ kind: 'note', title: 'Activity v2' }] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  await userEvent.click(page.getByRole('button', { name: 'Try again' }).first())

  await expect.element(page.getByRole('heading', { name: 'Activity v2' })).toBeVisible()
  await expect.poll(() => page.getByRole('alert').elements().length).toBe(1)
  expect(retryRequests).toEqual(['/backlit/zones/invoices/activity/42'])
})

test('blocks and zones keep their DOM nodes and unsaved text when the alert appears', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const activityEmbed: EmbedNode = {
    kind: 'embed',
    id: 'activity',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'activity', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Activity v1' }] },
    },
  }
  const notesEmbed: EmbedNode = {
    kind: 'embed',
    id: 'notes',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'notes', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Notes v1' }] },
    },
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
            activityEmbed,
            notesEmbed,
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
        <button
          type="button"
          onClick={() =>
            void refresh({ zones: [{ resource: 'invoices', zone: 'activity', args: ['42'] }] })
          }
        >
          Refresh activity
        </button>
        <button
          type="button"
          onClick={() =>
            void refresh({ zones: [{ resource: 'invoices', zone: 'notes', args: ['42'] }] })
          }
        >
          Refresh notes
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    blocks: { note: ({ node }) => <h2>{node.title}</h2>, editor: Editor },
  })
  await render(<Page />, { wrapper: Provider })
  const customer = page.getByLabelText('Customer')
  await expect.element(customer).toBeVisible()
  await userEvent.clear(customer)
  await userEvent.type(customer, 'Typed, not saved')
  const inputElementBefore = customer.element()
  const activityNodeBefore = elementByZone('invoices.activity')
  const notesNodeBefore = elementByZone('invoices.notes')

  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await expect
    .element(page.getByRole('alert').getByText('This section did not refresh.', { exact: true }))
    .toBeVisible()

  expect(customer.element()).toBe(inputElementBefore)
  expect(elementByZone('invoices.activity')).toBe(activityNodeBefore)
  expect(elementByZone('invoices.notes')).toBe(notesNodeBefore)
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
  const activityEmbed: EmbedNode = {
    kind: 'embed',
    id: 'activity',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'activity', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Activity v1' }] },
    },
  }
  const notesEmbed: EmbedNode = {
    kind: 'embed',
    id: 'notes',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'notes', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Notes v1' }] },
    },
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
          activityEmbed,
          notesEmbed,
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
        <button
          type="button"
          onClick={() =>
            void refresh({ zones: [{ resource: 'invoices', zone: 'activity', args: ['42'] }] })
          }
        >
          Refresh activity
        </button>
        <button
          type="button"
          onClick={() =>
            void refresh({ zones: [{ resource: 'invoices', zone: 'notes', args: ['42'] }] })
          }
        >
          Refresh notes
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    blocks: { note: ({ node }) => <h2>{node.title}</h2>, editor: Editor },
  })
  await render(<Page />, { wrapper: Provider })
  const customer = page.getByLabelText('Customer')
  await expect.element(customer).toBeVisible()
  await userEvent.clear(customer)
  await userEvent.type(customer, 'Typed, not saved')
  const inputElementBefore = customer.element()
  const activityNodeBefore = elementByZone('invoices.activity')
  const notesNodeBefore = elementByZone('invoices.notes')

  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await expect
    .element(page.getByRole('alert').getByText('This section did not refresh.', { exact: true }))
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
            {
              kind: 'zone',
              address: { resource: 'invoices', zone: 'activity', args: ['42'] },
              slots: { content: [{ kind: 'note', title: 'Activity v2' }] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  await userEvent.click(page.getByRole('button', { name: 'Try again' }))
  await userEvent.click(customer)
  await expect.element(customer).toHaveFocus()

  pendingActivity.resolve(undefined)
  await expect.element(page.getByRole('heading', { name: 'Activity v2' })).toBeVisible()
  await expect.element(page.getByRole('alert')).not.toBeInTheDocument()

  expect(customer.element()).toBe(inputElementBefore)
  expect(elementByZone('invoices.activity')).toBe(activityNodeBefore)
  expect(elementByZone('invoices.notes')).toBe(notesNodeBefore)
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
    blocks: { note: ({ node }) => <h2>{node.title}</h2>, editor: Editor },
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

test('a block outside any zone reads useRequestState() from the view', async ({ worker }) => {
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
    const requestState = useRequestState()
    return (
      <p>
        {node.title} state: {requestState}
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
    blocks: { note: StatusBlock },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByText('page state: ready', { exact: true })).toBeVisible()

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

  await expect.element(page.getByText('page state: refreshing', { exact: true })).toBeVisible()
  await manifestRequested.promise
})

test('useRequestState gives "refreshing" to a nested zone when its parent zone is refreshing', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const pendingPayments = Promise.withResolvers<undefined>()
  onTestFinished(() => {
    pendingPayments.resolve(undefined)
  })
  const paymentsEmbed: EmbedNode = {
    kind: 'embed',
    id: 'payments',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'payments', args: ['42'] },
      slots: {
        content: [
          { kind: 'note', title: 'payments' },
          {
            kind: 'embed',
            id: 'activity',
            zone: {
              kind: 'zone',
              address: { resource: 'invoices', zone: 'activity', args: ['42'] },
              slots: { content: [{ kind: 'note', title: 'activity' }] },
            },
          },
        ],
      },
    },
  }
  const notesEmbed: EmbedNode = {
    kind: 'embed',
    id: 'notes',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'notes', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'notes' }] },
    },
  }
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsEmbed, notesEmbed] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/payments/42', async () => {
      await pendingPayments.promise
      return HttpResponse.json(
        { ...successResponse, content: [paymentsEmbed.zone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  function ZoneStatus({ node }: BlockProps<Blocks['note']>) {
    const requestState = useRequestState()
    return (
      <p>
        {node.title} zone: {requestState}
      </p>
    )
  }
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button
          type="button"
          onClick={() =>
            void refresh({ zones: [{ resource: 'invoices', zone: 'payments', args: ['42'] }] })
          }
        >
          Refresh payments
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    blocks: { note: ZoneStatus },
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

test('useRequestState gives "refreshing" to zones when the parent view is refreshing', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const pendingRefresh = Promise.withResolvers<undefined>()
  onTestFinished(() => {
    pendingRefresh.resolve(undefined)
  })
  const paymentsEmbed: EmbedNode = {
    kind: 'embed',
    id: 'payments',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'payments', args: ['42'] },
      slots: {
        content: [
          { kind: 'note', title: 'payments' },
          {
            kind: 'embed',
            id: 'activity',
            zone: {
              kind: 'zone',
              address: { resource: 'invoices', zone: 'activity', args: ['42'] },
              slots: { content: [{ kind: 'note', title: 'activity' }] },
            },
          },
        ],
      },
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
        { ...successResponse, content: [paymentsEmbed] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  function ZoneStatus({ node }: BlockProps<Blocks['note']>) {
    const requestState = useRequestState()
    return (
      <p>
        {node.title} zone: {requestState}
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
    blocks: { note: ZoneStatus },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByText('activity zone: ready', { exact: true })).toBeVisible()

  worker.resetHandlers(
    manifestHandler,
    http.get('/backlit/views/invoices/show/42', async () => {
      await pendingRefresh.promise
      return HttpResponse.json(
        { ...successResponse, content: [paymentsEmbed] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  await userEvent.click(page.getByRole('button', { name: 'Refresh view' }))

  await expect.element(page.getByText('payments zone: refreshing', { exact: true })).toBeVisible()
  await expect.element(page.getByText('activity zone: refreshing', { exact: true })).toBeVisible()
  await manifestRequested.promise
})

test('useRequestState gives "refreshing" only to the nested zone when only the nested zone refreshes', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const pendingActivity = Promise.withResolvers<undefined>()
  onTestFinished(() => {
    pendingActivity.resolve(undefined)
  })
  const activityEmbed: EmbedNode = {
    kind: 'embed',
    id: 'activity',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'activity', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'activity' }] },
    },
  }
  const paymentsEmbed: EmbedNode = {
    kind: 'embed',
    id: 'payments',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'payments', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'payments' }, activityEmbed] },
    },
  }
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsEmbed] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/activity/42', async () => {
      await pendingActivity.promise
      return HttpResponse.json(
        { ...successResponse, content: [activityEmbed.zone] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  function ZoneStatus({ node }: BlockProps<Blocks['note']>) {
    const requestState = useRequestState()
    return (
      <p>
        {node.title} zone: {requestState}
      </p>
    )
  }
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button
          type="button"
          onClick={() =>
            void refresh({ zones: [{ resource: 'invoices', zone: 'activity', args: ['42'] }] })
          }
        >
          Refresh activity
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    blocks: { note: ZoneStatus },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByText('activity zone: ready', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))

  await expect.element(page.getByText('payments zone: ready', { exact: true })).toBeVisible()
  await expect.element(page.getByText('activity zone: refreshing', { exact: true })).toBeVisible()
  await manifestRequested.promise
})

test('useRequestState gives "error" only to the failed zone while its parent stays "ready"', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const activityEmbed: EmbedNode = {
    kind: 'embed',
    id: 'activity',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'activity', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'activity' }] },
    },
  }
  const paymentsEmbed: EmbedNode = {
    kind: 'embed',
    id: 'payments',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'payments', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'payments' }, activityEmbed] },
    },
  }
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsEmbed] },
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
    const requestState = useRequestState()
    return (
      <p>
        {node.title} zone: {requestState}
      </p>
    )
  }
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button
          type="button"
          onClick={() =>
            void refresh({ zones: [{ resource: 'invoices', zone: 'activity', args: ['42'] }] })
          }
        >
          Refresh activity
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    blocks: { note: ZoneStatus },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByText('activity zone: ready', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))

  await expect.element(page.getByText('payments zone: ready', { exact: true })).toBeVisible()
  await expect.element(page.getByText('activity zone: error', { exact: true })).toBeVisible()
  await manifestRequested.promise
})

test('useRequestState does not propagate "error" from a failed parent zone to a healthy nested zone', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const paymentsEmbed: EmbedNode = {
    kind: 'embed',
    id: 'payments',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'payments', args: ['42'] },
      slots: {
        content: [
          { kind: 'note', title: 'payments' },
          {
            kind: 'embed',
            id: 'activity',
            zone: {
              kind: 'zone',
              address: { resource: 'invoices', zone: 'activity', args: ['42'] },
              slots: { content: [{ kind: 'note', title: 'activity' }] },
            },
          },
        ],
      },
    },
  }
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [paymentsEmbed] },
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
    const requestState = useRequestState()
    return (
      <p>
        {node.title} zone: {requestState}
      </p>
    )
  }
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button
          type="button"
          onClick={() =>
            void refresh({ zones: [{ resource: 'invoices', zone: 'payments', args: ['42'] }] })
          }
        >
          Refresh payments
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    blocks: { note: ZoneStatus },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByText('activity zone: ready', { exact: true })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Refresh payments' }))

  await expect.element(page.getByText('payments zone: error', { exact: true })).toBeVisible()
  await expect.element(page.getByText('activity zone: ready', { exact: true })).toBeVisible()
  await manifestRequested.promise
})

test('useRequestState does not propagate "error" from a failed view refresh to healthy zones', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const paymentsEmbed: EmbedNode = {
    kind: 'embed',
    id: 'payments',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'payments', args: ['42'] },
      slots: {
        content: [
          { kind: 'note', title: 'payments' },
          {
            kind: 'embed',
            id: 'activity',
            zone: {
              kind: 'zone',
              address: { resource: 'invoices', zone: 'activity', args: ['42'] },
              slots: { content: [{ kind: 'note', title: 'activity' }] },
            },
          },
        ],
      },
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
        { ...successResponse, content: [{ kind: 'note', title: 'page' }, paymentsEmbed] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  function StatusBlock({ node }: BlockProps<Blocks['note']>) {
    const requestState = useRequestState()
    return (
      <p>
        {node.title} state: {requestState}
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
    blocks: { note: StatusBlock },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByText('activity state: ready', { exact: true })).toBeVisible()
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

  await expect.element(page.getByText('page state: error', { exact: true })).toBeVisible()
  await expect.element(page.getByText('payments state: ready', { exact: true })).toBeVisible()
  await expect.element(page.getByText('activity state: ready', { exact: true })).toBeVisible()
  await manifestRequested.promise
})

test('useRequestState defaults to "ready" outside BacklitView', async () => {
  function StatusBlock({ node }: BlockProps<Blocks['note']>) {
    const requestState = useRequestState()
    return (
      <p>
        {node.title} state: {requestState}
      </p>
    )
  }
  const { Provider } = createBacklitTestProvider({ blocks: { note: StatusBlock } })

  await render(<Slot nodes={[{ kind: 'note', title: 'standalone' }]} />, {
    wrapper: Provider,
  })

  await expect.element(page.getByText('standalone state: ready', { exact: true })).toBeVisible()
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
              kind: 'embed',
              id: 'activity',
              zone: {
                kind: 'zone',
                address: { resource: 'invoices', zone: 'activity', args: ['42'] },
                slots: { content: [{ kind: 'note', title: 'Activity v1' }] },
              },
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
    blocks: { note: ({ node }) => <h2>{node.title}</h2>, editor: Editor },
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
              kind: 'embed',
              id: 'activity',
              zone: {
                kind: 'zone',
                address: { resource: 'invoices', zone: 'activity', args: ['42'] },
                slots: { content: [{ kind: 'note', title: 'Activity v1' }] },
              },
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
        <button
          type="button"
          onClick={() =>
            void refresh({ zones: [{ resource: 'invoices', zone: 'activity', args: ['42'] }] })
          }
        >
          Refresh activity
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()
  await userEvent.click(page.getByRole('button', { name: 'Refresh activity' }))
  await expect.element(page.getByRole('alert')).toBeVisible()

  expect(await axeViolations()).toEqual([])
  await manifestRequested.promise
})

test('useCurrentZone returns null outside any zone in BacklitView and exposes each mounted zone id and address inside zones', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const seenZones = new Map<string, CurrentZone | null>()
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
            { kind: 'note', title: 'Page' },
            {
              kind: 'embed',
              id: 'payments',
              zone: {
                kind: 'zone',
                address: { resource: 'invoices', zone: 'payments', args: ['42'] },
                slots: {
                  content: [
                    { kind: 'note', title: 'Payments' },
                    {
                      kind: 'embed',
                      id: 'activity',
                      zone: {
                        kind: 'zone',
                        address: { resource: 'invoices', zone: 'activity', args: ['42'] },
                        slots: { content: [{ kind: 'note', title: 'Activity' }] },
                      },
                    },
                  ],
                },
              },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  function ZoneReader({ node }: BlockProps<Blocks['note']>) {
    seenZones.set(node.title, useCurrentZone())
    return <h2>{node.title}</h2>
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    blocks: { note: ZoneReader },
  })

  await render(<BacklitView />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Activity' })).toBeVisible()

  expect(seenZones.get('Page')).toBeNull()
  expect(seenZones.get('Payments')).toEqual({
    id: elementByZone('invoices.payments').getAttribute('data-zone-id'),
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
  })
  expect(seenZones.get('Activity')).toEqual({
    id: elementByZone('invoices.activity').getAttribute('data-zone-id'),
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
  })
  await manifestRequested.promise
})

test('clicking "Try again" on one failed instance of two identical zones retries only that instance by zoneId', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const retryRequests: string[] = []
  const firstActivityEmbed: EmbedNode = {
    kind: 'embed',
    id: 'activity-1',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'activity', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Activity v1' }] },
    },
  }
  const secondActivityEmbed: EmbedNode = {
    kind: 'embed',
    id: 'activity-2',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'activity', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Activity v1' }] },
    },
  }
  worker.resetHandlers(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    }),
    http.get('/backlit/views/invoices/show/42', () =>
      HttpResponse.json(
        { ...successResponse, content: [firstActivityEmbed, secondActivityEmbed] },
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
        <button
          type="button"
          onClick={() =>
            void refresh({ zones: [{ resource: 'invoices', zone: 'activity', args: ['42'] }] })
          }
        >
          Refresh all activity
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect
    .poll(() => page.getByRole('heading', { name: 'Activity v1' }).elements().length)
    .toBe(2)
  await manifestRequested.promise

  await userEvent.click(page.getByRole('button', { name: 'Refresh all activity' }))
  await expect.poll(() => page.getByRole('alert').elements().length).toBe(2)

  worker.resetHandlers(
    http.get('/backlit/zones/invoices/activity/42', ({ request }) => {
      retryRequests.push(new URL(request.url).pathname)
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'zone',
              address: { resource: 'invoices', zone: 'activity', args: ['42'] },
              slots: { content: [{ kind: 'note', title: 'Activity v2' }] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  await userEvent.click(page.getByRole('button', { name: 'Try again' }).first())

  await expect.element(page.getByRole('heading', { name: 'Activity v2' })).toBeVisible()
  await expect.element(page.getByRole('heading', { name: 'Activity v1' })).toBeVisible()
  await expect.poll(() => page.getByRole('alert').elements().length).toBe(1)
  const mountedZones = elementsByZone('invoices.activity')
  expect(mountedZones[0]?.getAttribute('data-state')).toBe('ready')
  expect(mountedZones[1]?.getAttribute('data-state')).toBe('error')
  expect(retryRequests).toEqual(['/backlit/zones/invoices/activity/42'])
})

test('refreshing one of 4 identical zones inside sibling cards by zoneId updates only that zone without re-rendering sibling cards or other zone instances', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const zoneRequests: string[] = []
  const cardRenderCounts = new Map<string, number>()
  const zoneRenderCounts = new Map<string, number>()
  const createStatsEmbed = (id: string): EmbedNode => ({
    kind: 'embed',
    id,
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'stats', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Stats v1' }] },
    },
  })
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
            { kind: 'card', title: 'Card 1', slots: { content: [createStatsEmbed('stats-1')] } },
            { kind: 'card', title: 'Card 2', slots: { content: [createStatsEmbed('stats-2')] } },
            { kind: 'card', title: 'Card 3', slots: { content: [createStatsEmbed('stats-3')] } },
            { kind: 'card', title: 'Card 4', slots: { content: [createStatsEmbed('stats-4')] } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/stats/42', ({ request }) => {
      zoneRequests.push(new URL(request.url).pathname)
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'zone',
              address: { resource: 'invoices', zone: 'stats', args: ['42'] },
              slots: { content: [{ kind: 'note', title: 'Stats v2' }] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  function Card({ node }: BlockProps<Blocks['card']>) {
    cardRenderCounts.set(node.title, (cardRenderCounts.get(node.title) ?? 0) + 1)
    return (
      <section aria-label={node.title}>
        <Slot nodes={node.slots.content} />
      </section>
    )
  }
  function ZoneNote({ node }: BlockProps<Blocks['note']>) {
    const currentZone = useCurrentZone()
    const refresh = useRefresh()
    if (currentZone !== null) {
      zoneRenderCounts.set(currentZone.id, (zoneRenderCounts.get(currentZone.id) ?? 0) + 1)
    }
    return (
      <div>
        <h2>{node.title}</h2>
        <button
          type="button"
          onClick={() => {
            if (currentZone !== null) {
              void refresh({ zoneId: currentZone.id })
            }
          }}
        >
          Refresh zone
        </button>
      </div>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    blocks: { card: Card, note: ZoneNote },
  })
  await render(<BacklitView />, { wrapper: Provider })
  await expect.poll(() => page.getByRole('heading', { name: 'Stats v1' }).elements().length).toBe(4)
  await manifestRequested.promise

  const mountedZones = elementsByZone('invoices.stats')
  expect(mountedZones).toHaveLength(4)
  const zoneIds = mountedZones
    .map((zone) => zone.getAttribute('data-zone-id'))
    .filter((id): id is string => id !== null && id !== '')
  expect(zoneIds).toHaveLength(4)
  expect(new Set(zoneIds).size).toBe(4)
  const [firstZoneId, , thirdZoneId, fourthZoneId] = zoneIds
  const hasMissingZoneId =
    firstZoneId === undefined || thirdZoneId === undefined || fourthZoneId === undefined
  if (hasMissingZoneId) {
    throw new Error('Expected four non-empty mounted zone IDs')
  }

  const baselineCardRenders = new Map(cardRenderCounts)
  const baselineZoneRenders = new Map(zoneRenderCounts)
  expect(baselineZoneRenders.get(firstZoneId)).toBeGreaterThan(0)
  expect(baselineZoneRenders.get(thirdZoneId)).toBeGreaterThan(0)
  expect(baselineZoneRenders.get(fourthZoneId)).toBeGreaterThan(0)

  await userEvent.click(
    page.getByRole('region', { name: 'Card 2' }).getByRole('button', { name: 'Refresh zone' })
  )

  await expect
    .element(
      page.getByRole('region', { name: 'Card 2' }).getByRole('heading', { name: 'Stats v2' })
    )
    .toBeVisible()
  await expect
    .element(
      page.getByRole('region', { name: 'Card 1' }).getByRole('heading', { name: 'Stats v1' })
    )
    .toBeVisible()
  await expect
    .element(
      page.getByRole('region', { name: 'Card 3' }).getByRole('heading', { name: 'Stats v1' })
    )
    .toBeVisible()
  await expect
    .element(
      page.getByRole('region', { name: 'Card 4' }).getByRole('heading', { name: 'Stats v1' })
    )
    .toBeVisible()
  expect(zoneRequests).toEqual(['/backlit/zones/invoices/stats/42'])
  expect(cardRenderCounts).toEqual(baselineCardRenders)
  expect(zoneRenderCounts.get(firstZoneId)).toBe(baselineZoneRenders.get(firstZoneId))
  expect(zoneRenderCounts.get(thirdZoneId)).toBe(baselineZoneRenders.get(thirdZoneId))
  expect(zoneRenderCounts.get(fourthZoneId)).toBe(baselineZoneRenders.get(fourthZoneId))
})

test('refreshing one of 4 identical zones inside sibling cards by zoneId keeps sibling forms, unsaved input values, DOM nodes, and focus intact', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const pendingStats = Promise.withResolvers<undefined>()
  onTestFinished(() => {
    pendingStats.resolve(undefined)
  })
  const createStatsEmbed = (id: string): EmbedNode => ({
    kind: 'embed',
    id,
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'stats', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Stats v1' }] },
    },
  })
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
              kind: 'card',
              title: 'Card 1',
              slots: {
                content: [
                  { kind: 'editor', label: 'Card 1 draft', initialValue: 'Initial 1' },
                  createStatsEmbed('stats-1'),
                ],
              },
            },
            {
              kind: 'card',
              title: 'Card 2',
              slots: {
                content: [
                  { kind: 'editor', label: 'Card 2 draft', initialValue: 'Initial 2' },
                  createStatsEmbed('stats-2'),
                ],
              },
            },
            {
              kind: 'card',
              title: 'Card 3',
              slots: {
                content: [
                  { kind: 'editor', label: 'Card 3 draft', initialValue: 'Initial 3' },
                  createStatsEmbed('stats-3'),
                ],
              },
            },
            {
              kind: 'card',
              title: 'Card 4',
              slots: {
                content: [
                  { kind: 'editor', label: 'Card 4 draft', initialValue: 'Initial 4' },
                  createStatsEmbed('stats-4'),
                ],
              },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/stats/42', async () => {
      await pendingStats.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'zone',
              address: { resource: 'invoices', zone: 'stats', args: ['42'] },
              slots: { content: [{ kind: 'note', title: 'Stats v2' }] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  function Card({ node }: BlockProps<Blocks['card']>) {
    return (
      <section aria-label={node.title}>
        <Slot nodes={node.slots.content} />
      </section>
    )
  }
  function FormEditor({ node }: BlockProps<Blocks['editor']>) {
    const [value, setValue] = useState(node.initialValue)
    return (
      <form>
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
      </form>
    )
  }
  function ZoneNote({ node }: BlockProps<Blocks['note']>) {
    const currentZone = useCurrentZone()
    const refresh = useRefresh()
    return (
      <div>
        <h2>{node.title}</h2>
        <button
          type="button"
          onClick={() => {
            if (currentZone !== null) {
              void refresh({ zoneId: currentZone.id })
            }
          }}
        >
          Refresh zone
        </button>
      </div>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    blocks: { card: Card, editor: FormEditor, note: ZoneNote },
  })
  await render(<BacklitView />, { wrapper: Provider })
  await expect.poll(() => page.getByRole('heading', { name: 'Stats v1' }).elements().length).toBe(4)
  await manifestRequested.promise

  const card1Input = page.getByLabelText('Card 1 draft')
  const card2Input = page.getByLabelText('Card 2 draft')
  const card3Input = page.getByLabelText('Card 3 draft')
  const card4Input = page.getByLabelText('Card 4 draft')
  await userEvent.clear(card1Input)
  await userEvent.type(card1Input, 'Unsaved 1')
  await userEvent.clear(card2Input)
  await userEvent.type(card2Input, 'Unsaved 2')
  await userEvent.clear(card3Input)
  await userEvent.type(card3Input, 'Unsaved 3')
  await userEvent.clear(card4Input)
  await userEvent.type(card4Input, 'Unsaved 4')
  const inputNodesBefore = [
    card1Input.element(),
    card2Input.element(),
    card3Input.element(),
    card4Input.element(),
  ]
  const zoneNodesBefore = elementsByZone('invoices.stats')
  const [firstZone, secondZone, thirdZone, fourthZone] = zoneNodesBefore
  const hasMissingZone =
    firstZone === undefined ||
    secondZone === undefined ||
    thirdZone === undefined ||
    fourthZone === undefined
  if (hasMissingZone) {
    throw new Error('Expected four mounted zone elements')
  }

  await userEvent.click(
    page.getByRole('region', { name: 'Card 2' }).getByRole('button', { name: 'Refresh zone' })
  )
  await expect.element(page.elementLocator(secondZone)).toHaveAttribute('data-state', 'refreshing')
  await expect.element(page.elementLocator(firstZone)).toHaveAttribute('data-state', 'ready')
  await expect.element(page.elementLocator(thirdZone)).toHaveAttribute('data-state', 'ready')
  await expect.element(page.elementLocator(fourthZone)).toHaveAttribute('data-state', 'ready')

  await userEvent.click(card1Input)
  await expect.element(card1Input).toHaveFocus()

  pendingStats.resolve(undefined)
  await expect
    .element(
      page.getByRole('region', { name: 'Card 2' }).getByRole('heading', { name: 'Stats v2' })
    )
    .toBeVisible()

  expect([
    card1Input.element(),
    card2Input.element(),
    card3Input.element(),
    card4Input.element(),
  ]).toEqual(inputNodesBefore)
  expect(elementsByZone('invoices.stats')).toEqual(zoneNodesBefore)
  await expect.element(card1Input).toHaveValue('Unsaved 1')
  await expect.element(card2Input).toHaveValue('Unsaved 2')
  await expect.element(card3Input).toHaveValue('Unsaved 3')
  await expect.element(card4Input).toHaveValue('Unsaved 4')
  await expect.element(card1Input).toHaveFocus()
})

test('refreshing by zones address reloads all matching instances without re-rendering sibling cards or non-matching zone instances', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const requestedPaths: string[] = []
  const cardRenderCounts = new Map<string, number>()
  const zoneRenderCounts = new Map<string, number>()
  const createMatchingStatsEmbed = (id: string): EmbedNode => ({
    kind: 'embed',
    id,
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'stats', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Stats 42 v1' }] },
    },
  })
  const otherArgStatsEmbed: EmbedNode = {
    kind: 'embed',
    id: 'stats-99',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'stats', args: ['99'] },
      slots: { content: [{ kind: 'note', title: 'Stats 99 v1' }] },
    },
  }
  const notesEmbed: EmbedNode = {
    kind: 'embed',
    id: 'notes-42',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'notes', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Notes 42 v1' }] },
    },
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
              kind: 'card',
              title: 'Card 1',
              slots: { content: [createMatchingStatsEmbed('stats-42-a')] },
            },
            {
              kind: 'card',
              title: 'Card 2',
              slots: { content: [createMatchingStatsEmbed('stats-42-b')] },
            },
            { kind: 'card', title: 'Card 3', slots: { content: [otherArgStatsEmbed] } },
            { kind: 'card', title: 'Card 4', slots: { content: [notesEmbed] } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/stats/42', ({ request }) => {
      requestedPaths.push(new URL(request.url).pathname)
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'zone',
              address: { resource: 'invoices', zone: 'stats', args: ['42'] },
              slots: { content: [{ kind: 'note', title: 'Stats 42 v2' }] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    }),
    http.get('/backlit/zones/*', ({ request }) => {
      requestedPaths.push(new URL(request.url).pathname)
      return HttpResponse.json(successResponse, {
        headers: { 'content-type': BACKLIT_MEDIA_TYPE },
      })
    })
  )
  function Card({ node }: BlockProps<Blocks['card']>) {
    cardRenderCounts.set(node.title, (cardRenderCounts.get(node.title) ?? 0) + 1)
    return (
      <section aria-label={node.title}>
        <Slot nodes={node.slots.content} />
      </section>
    )
  }
  function ZoneNote({ node }: BlockProps<Blocks['note']>) {
    const currentZone = useCurrentZone()
    if (currentZone !== null) {
      zoneRenderCounts.set(currentZone.id, (zoneRenderCounts.get(currentZone.id) ?? 0) + 1)
    }
    return <h2>{node.title}</h2>
  }
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button
          type="button"
          onClick={() =>
            void refresh({ zones: [{ resource: 'invoices', zone: 'stats', args: ['42'] }] })
          }
        >
          Refresh stats 42
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    blocks: { card: Card, note: ZoneNote },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Notes 42 v1' })).toBeVisible()
  await manifestRequested.promise

  const statsZones = elementsByZone('invoices.stats')
  expect(statsZones).toHaveLength(3)
  const card3ZoneId = statsZones[2]?.getAttribute('data-zone-id') ?? null
  const card4ZoneId = elementByZone('invoices.notes').getAttribute('data-zone-id')
  const hasMissingZoneId =
    card3ZoneId === null || card3ZoneId === '' || card4ZoneId === null || card4ZoneId === ''
  if (hasMissingZoneId) {
    throw new Error('Expected non-empty data-zone-id on non-matching zones')
  }
  const baselineCardRenders = new Map(cardRenderCounts)
  const baselineCard3ZoneRenders = zoneRenderCounts.get(card3ZoneId)
  const baselineCard4ZoneRenders = zoneRenderCounts.get(card4ZoneId)
  expect(baselineCard3ZoneRenders).toBeGreaterThan(0)
  expect(baselineCard4ZoneRenders).toBeGreaterThan(0)

  await userEvent.click(page.getByRole('button', { name: 'Refresh stats 42' }))

  await expect
    .element(
      page.getByRole('region', { name: 'Card 1' }).getByRole('heading', { name: 'Stats 42 v2' })
    )
    .toBeVisible()
  await expect
    .element(
      page.getByRole('region', { name: 'Card 2' }).getByRole('heading', { name: 'Stats 42 v2' })
    )
    .toBeVisible()
  await expect
    .element(
      page.getByRole('region', { name: 'Card 3' }).getByRole('heading', { name: 'Stats 99 v1' })
    )
    .toBeVisible()
  await expect
    .element(
      page.getByRole('region', { name: 'Card 4' }).getByRole('heading', { name: 'Notes 42 v1' })
    )
    .toBeVisible()
  expect(requestedPaths).toEqual([
    '/backlit/zones/invoices/stats/42',
    '/backlit/zones/invoices/stats/42',
  ])
  expect(cardRenderCounts).toEqual(baselineCardRenders)
  expect(zoneRenderCounts.get(card3ZoneId)).toBe(baselineCard3ZoneRenders)
  expect(zoneRenderCounts.get(card4ZoneId)).toBe(baselineCard4ZoneRenders)
})

test('refreshing by zones address keeps non-matching sibling forms, unsaved input values, DOM nodes, and focus intact', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const pendingStatsRefresh = Promise.withResolvers<undefined>()
  onTestFinished(() => {
    pendingStatsRefresh.resolve(undefined)
  })
  const createMatchingStatsEmbed = (id: string): EmbedNode => ({
    kind: 'embed',
    id,
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'stats', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Stats 42 v1' }] },
    },
  })
  const otherArgStatsEmbed: EmbedNode = {
    kind: 'embed',
    id: 'stats-99',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'stats', args: ['99'] },
      slots: { content: [{ kind: 'note', title: 'Stats 99 v1' }] },
    },
  }
  const notesEmbed: EmbedNode = {
    kind: 'embed',
    id: 'notes-42',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'notes', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Notes 42 v1' }] },
    },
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
              kind: 'card',
              title: 'Card 1',
              slots: { content: [createMatchingStatsEmbed('stats-42-a')] },
            },
            {
              kind: 'card',
              title: 'Card 2',
              slots: { content: [createMatchingStatsEmbed('stats-42-b')] },
            },
            {
              kind: 'card',
              title: 'Card 3',
              slots: {
                content: [
                  { kind: 'editor', label: 'Card 3 draft', initialValue: 'Initial 3' },
                  otherArgStatsEmbed,
                ],
              },
            },
            {
              kind: 'card',
              title: 'Card 4',
              slots: {
                content: [
                  { kind: 'editor', label: 'Card 4 draft', initialValue: 'Initial 4' },
                  notesEmbed,
                ],
              },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/zones/invoices/stats/42', async () => {
      await pendingStatsRefresh.promise
      return HttpResponse.json(
        {
          ...successResponse,
          content: [
            {
              kind: 'zone',
              address: { resource: 'invoices', zone: 'stats', args: ['42'] },
              slots: { content: [{ kind: 'note', title: 'Stats 42 v2' }] },
            },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  function Card({ node }: BlockProps<Blocks['card']>) {
    return (
      <section aria-label={node.title}>
        <Slot nodes={node.slots.content} />
      </section>
    )
  }
  function FormEditor({ node }: BlockProps<Blocks['editor']>) {
    const [value, setValue] = useState(node.initialValue)
    return (
      <form>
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
      </form>
    )
  }
  function Page() {
    const refresh = useRefresh()
    return (
      <>
        <BacklitView />
        <button
          type="button"
          onClick={() =>
            void refresh({ zones: [{ resource: 'invoices', zone: 'stats', args: ['42'] }] })
          }
        >
          Refresh stats 42
        </button>
      </>
    )
  }
  const { Provider } = createBacklitTestProvider({
    initialPath: '/invoices/show/42',
    blocks: { card: Card, editor: FormEditor, note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Page />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Notes 42 v1' })).toBeVisible()
  await manifestRequested.promise

  const card3Input = page.getByLabelText('Card 3 draft')
  const card4Input = page.getByLabelText('Card 4 draft')
  await userEvent.clear(card3Input)
  await userEvent.type(card3Input, 'Unsaved 3')
  await userEvent.clear(card4Input)
  await userEvent.type(card4Input, 'Unsaved 4')
  const card3InputNodeBefore = card3Input.element()
  const card4InputNodeBefore = card4Input.element()
  const statsZones = elementsByZone('invoices.stats')
  const [firstStatsZone, secondStatsZone, thirdStatsZone] = statsZones
  const hasMissingStatsZone =
    firstStatsZone === undefined || secondStatsZone === undefined || thirdStatsZone === undefined
  if (hasMissingStatsZone) {
    throw new Error('Expected three mounted stats zone elements')
  }

  await userEvent.click(page.getByRole('button', { name: 'Refresh stats 42' }))
  await expect
    .element(page.elementLocator(firstStatsZone))
    .toHaveAttribute('data-state', 'refreshing')
  await expect
    .element(page.elementLocator(secondStatsZone))
    .toHaveAttribute('data-state', 'refreshing')
  await expect.element(page.elementLocator(thirdStatsZone)).toHaveAttribute('data-state', 'ready')
  await expect
    .element(page.elementLocator(elementByZone('invoices.notes')))
    .toHaveAttribute('data-state', 'ready')

  await userEvent.click(card3Input)
  await expect.element(card3Input).toHaveFocus()

  pendingStatsRefresh.resolve(undefined)
  await expect
    .element(
      page.getByRole('region', { name: 'Card 1' }).getByRole('heading', { name: 'Stats 42 v2' })
    )
    .toBeVisible()
  await expect
    .element(
      page.getByRole('region', { name: 'Card 2' }).getByRole('heading', { name: 'Stats 42 v2' })
    )
    .toBeVisible()
  expect(card3Input.element()).toBe(card3InputNodeBefore)
  expect(card4Input.element()).toBe(card4InputNodeBefore)
  await expect.element(card3Input).toHaveValue('Unsaved 3')
  await expect.element(card4Input).toHaveValue('Unsaved 4')
  await expect.element(card3Input).toHaveFocus()
})
