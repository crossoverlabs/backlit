import { http, HttpResponse } from 'msw'
import { expect, onTestFinished, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { BacklitView, DefaultShell, useRouter, type RouterAdapterContract } from '../src/main.ts'
import { createMemoryRouter } from '../src/routers/memory_router.ts'
import {
  appManifest,
  BACKLIT_MEDIA_TYPE,
  errorResponse,
  successResponse,
} from './fixtures/responses.ts'
import { axeViolations } from './helpers/axe.ts'
import { createBacklitTestProvider } from './helpers/backlit_provider.tsx'
import type {} from './helpers/blocks.ts'
import { elementBySlot, elementsBySlot } from './helpers/slots.ts'
import { test } from './helpers/test.ts'

test('DefaultShell renders the header, sidebar, breadcrumb, and main content panel', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        {
          ...appManifest,
          home: { resource: 'invoices', view: 'index' },
          navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createBacklitTestProvider()

  await render(
    <DefaultShell>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('banner')).toBeVisible()
  await expect.element(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
  await expect.element(page.getByRole('navigation', { name: 'Breadcrumb' })).toBeVisible()
  const main = page.getByRole('main')
  await expect.element(main).toBeVisible()
  await expect.element(main.getByRole('heading', { name: 'Invoices' })).toBeVisible()
})

test('DefaultShell sets stable data-slot names on each loaded shell part', async ({ worker }) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        {
          ...appManifest,
          title: 'Acme admin',
          home: { resource: 'invoices', view: 'index' },
          navigation: [
            { label: 'Invoices', to: { resource: 'invoices', view: 'index' } },
            { label: 'Customers', to: { resource: 'customers', view: 'index' } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createBacklitTestProvider()

  await render(
    <DefaultShell>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  const header = page.getByRole('banner')
  const sidebar = page.getByRole('navigation', { name: 'Main' })
  const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' })
  const panel = page.getByRole('main')

  await expect.element(header.getByText('Acme admin', { exact: true })).toBeVisible()
  await expect.element(sidebar.getByRole('link', { name: 'Invoices' })).toBeVisible()

  await expect.element(header).toHaveAttribute('data-slot', 'shell-header')
  await expect
    .element(header.getByRole('button', { name: 'Toggle sidebar' }))
    .toHaveAttribute('data-slot', 'shell-sidebar-toggle')
  await expect
    .element(header.getByText('Acme admin', { exact: true }))
    .toHaveAttribute('data-slot', 'shell-title')
  await expect.element(breadcrumb).toHaveAttribute('data-slot', 'shell-breadcrumbs')
  await expect
    .element(breadcrumb.getByRole('listitem'))
    .toHaveAttribute('data-slot', 'shell-breadcrumb')
  await expect.element(sidebar).toHaveAttribute('data-slot', 'shell-sidebar')
  await expect.element(sidebar.getByRole('listitem')).toHaveLength(2)
  await expect
    .element(sidebar.getByRole('listitem').nth(0))
    .toHaveAttribute('data-slot', 'shell-nav-item')
  await expect
    .element(sidebar.getByRole('listitem').nth(1))
    .toHaveAttribute('data-slot', 'shell-nav-item')
  await expect.element(panel).toHaveAttribute('data-slot', 'shell-panel')

  await expect.element(page.elementLocator(elementBySlot('shell'))).toBeVisible()
  await expect.element(page.elementLocator(elementBySlot('shell-brand'))).toBeVisible()
  await expect.element(page.elementLocator(elementBySlot('shell-logo'))).toBeVisible()
  await expect.element(page.elementLocator(elementBySlot('shell-body'))).toBeVisible()
  await expect.element(page.elementLocator(elementBySlot('progress-bar'))).toBeInTheDocument()
})

test('DefaultShell renders the app title and aria-hidden initial logo mark from the manifest', async ({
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
  const { Provider } = createBacklitTestProvider()

  await render(
    <DefaultShell>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  const header = page.getByRole('banner')
  await expect.element(header.getByText('Acme admin', { exact: true })).toBeVisible()
  const logo = page.elementLocator(elementBySlot('shell-logo'))
  await expect.element(logo).toHaveTextContent('A')
  await expect.element(logo).toHaveAttribute('aria-hidden', 'true')
})

test('DefaultShell renders only the toggle control in the header, with no search, notifications or user menu', async ({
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
  const { Provider } = createBacklitTestProvider()

  await render(
    <DefaultShell>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  const header = page.getByRole('banner')
  await expect.element(header.getByText('Acme admin', { exact: true })).toBeVisible()
  await expect.element(header.getByRole('button', { name: 'Toggle sidebar' })).toBeVisible()
  await expect.element(header.getByRole('searchbox')).not.toBeInTheDocument()
  await expect.element(header.getByRole('button')).toHaveLength(1)
})

test('DefaultShell omits the brand logo and title when the manifest title is empty', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        {
          ...appManifest,
          title: '',
          navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createBacklitTestProvider()

  await render(
    <DefaultShell>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('link', { name: 'Invoices' })).toBeVisible()
  expect(elementsBySlot('shell-logo')).toHaveLength(0)
  expect(elementsBySlot('shell-title')).toHaveLength(0)
})

test('DefaultShell shows one breadcrumb for the active navigation entry with no link and no switcher', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        {
          ...appManifest,
          home: { resource: 'invoices', view: 'index' },
          navigation: [
            { label: 'Invoices', to: { resource: 'invoices', view: 'index' } },
            { label: 'Customers', to: { resource: 'customers', view: 'index' } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createBacklitTestProvider()

  await render(
    <DefaultShell>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' })
  await expect.element(breadcrumb.getByText('Invoices', { exact: true })).toBeVisible()
  await expect
    .element(breadcrumb.getByText('Invoices', { exact: true }))
    .toHaveAttribute('aria-current', 'page')
  await expect.element(breadcrumb.getByRole('link')).not.toBeInTheDocument()
  await expect.element(breadcrumb.getByRole('button')).not.toBeInTheDocument()
  await expect.element(breadcrumb.getByRole('listitem')).toHaveLength(1)
})

test('DefaultShell moves aria-current="page" to the clicked sidebar navigation entry', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        {
          ...appManifest,
          home: { resource: 'invoices', view: 'index' },
          navigation: [
            { label: 'Invoices', to: { resource: 'invoices', view: 'index' } },
            { label: 'Customers', to: { resource: 'customers', view: 'index' } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/views/invoices/index', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'All invoices' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/views/customers/index', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'All customers' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createBacklitTestProvider({
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })

  await render(
    <DefaultShell>
      <BacklitView />
    </DefaultShell>,
    { wrapper: Provider }
  )

  const sidebar = page.getByRole('navigation', { name: 'Main' })
  await expect.element(page.getByRole('heading', { name: 'All invoices' })).toBeVisible()
  await expect
    .element(sidebar.getByRole('link', { name: 'Invoices' }))
    .toHaveAttribute('aria-current', 'page')

  await userEvent.click(sidebar.getByRole('link', { name: 'Customers' }))

  await expect.element(page.getByRole('heading', { name: 'All customers' })).toBeVisible()
  await expect
    .element(sidebar.getByRole('link', { name: 'Customers' }))
    .toHaveAttribute('aria-current', 'page')
  await expect
    .element(sidebar.getByRole('link', { name: 'Invoices' }))
    .not.toHaveAttribute('aria-current')
})

test('DefaultShell updates the breadcrumb label when navigating to another sidebar entry', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        {
          ...appManifest,
          home: { resource: 'invoices', view: 'index' },
          navigation: [
            { label: 'Invoices', to: { resource: 'invoices', view: 'index' } },
            { label: 'Customers', to: { resource: 'customers', view: 'index' } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/views/invoices/index', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'All invoices' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/views/customers/index', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'All customers' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createBacklitTestProvider({
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })

  await render(
    <DefaultShell>
      <BacklitView />
    </DefaultShell>,
    { wrapper: Provider }
  )

  const sidebar = page.getByRole('navigation', { name: 'Main' })
  const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' })
  await expect.element(page.getByRole('heading', { name: 'All invoices' })).toBeVisible()
  await expect.element(breadcrumb.getByText('Invoices', { exact: true })).toBeVisible()

  await userEvent.click(sidebar.getByRole('link', { name: 'Customers' }))

  await expect.element(page.getByRole('heading', { name: 'All customers' })).toBeVisible()
  await expect.element(breadcrumb.getByText('Customers', { exact: true })).toBeVisible()
})

test('DefaultShell shows no breadcrumb items when no navigation entry is active', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        {
          ...appManifest,
          navigation: [
            { label: 'Invoices', to: { resource: 'invoices', view: 'index' } },
            { label: 'Customers', to: { resource: 'customers', view: 'index' } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createBacklitTestProvider({ initialPath: '/settings' })

  await render(
    <DefaultShell>
      <h1>Settings</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('link', { name: 'Invoices' })).toBeVisible()
  const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' })
  await expect.element(breadcrumb.getByRole('listitem')).not.toBeInTheDocument()
})

test('DefaultShell passes manifest entries through transformNavigation so an app can add a custom page entry', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        {
          ...appManifest,
          navigation: [
            { label: 'Invoices', to: { resource: 'invoices', view: 'index' } },
            { label: 'Customers', to: { resource: 'customers', view: 'index' } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createBacklitTestProvider()

  await render(
    <DefaultShell
      transformNavigation={(entries) => [...entries, { label: 'Reports', to: '/reports' }]}
    >
      <h1>Workspace</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  const sidebar = page.getByRole('navigation', { name: 'Main' })
  await expect.element(sidebar.getByRole('link', { name: 'Invoices' })).toBeVisible()
  await expect.element(sidebar.getByRole('link', { name: 'Customers' })).toBeVisible()
  await expect.element(sidebar.getByRole('link', { name: 'Reports' })).toBeVisible()
})

test('DefaultShell marks a custom navigation entry active in the sidebar when clicked', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        {
          ...appManifest,
          navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createBacklitTestProvider()

  await render(
    <DefaultShell
      transformNavigation={(entries) => [...entries, { label: 'Reports', to: '/reports' }]}
    >
      <h1>Workspace</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  const sidebar = page.getByRole('navigation', { name: 'Main' })
  await userEvent.click(sidebar.getByRole('link', { name: 'Reports' }))

  await expect
    .element(sidebar.getByRole('link', { name: 'Reports' }))
    .toHaveAttribute('aria-current', 'page')
})

test('DefaultShell updates the breadcrumb to a custom navigation entry label when clicked', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        {
          ...appManifest,
          navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createBacklitTestProvider()

  await render(
    <DefaultShell
      transformNavigation={(entries) => [...entries, { label: 'Reports', to: '/reports' }]}
    >
      <h1>Workspace</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  const sidebar = page.getByRole('navigation', { name: 'Main' })
  const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' })
  await userEvent.click(sidebar.getByRole('link', { name: 'Reports' }))

  await expect.element(breadcrumb.getByText('Reports', { exact: true })).toBeVisible()
})

test('DefaultShell hides the sidebar when the toggle button is clicked', async ({ worker }) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    })
  )
  const { Provider } = createBacklitTestProvider()

  await render(
    <DefaultShell>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  const shell = page.elementLocator(elementBySlot('shell'))
  const toggle = page.getByRole('button', { name: 'Toggle sidebar' })
  await expect.element(shell).toHaveAttribute('data-sidebar-open', 'true')
  await expect.element(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect.element(page.getByRole('navigation', { name: 'Main' })).toBeVisible()

  await userEvent.click(toggle)

  await expect.element(shell).toHaveAttribute('data-sidebar-open', 'false')
  await expect.element(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect.element(page.getByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
  await manifestRequested.promise
})

test('DefaultShell reopens a hidden sidebar when the toggle button is clicked again', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    })
  )
  const { Provider } = createBacklitTestProvider()

  await render(
    <DefaultShell>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  const shell = page.elementLocator(elementBySlot('shell'))
  const toggle = page.getByRole('button', { name: 'Toggle sidebar' })
  await userEvent.click(toggle)
  await expect.element(page.getByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()

  await userEvent.click(toggle)

  await expect.element(shell).toHaveAttribute('data-sidebar-open', 'true')
  await expect.element(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect.element(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
  await manifestRequested.promise
})

test('DefaultShell resets an uncontrolled sidebar to open after remount', async ({ worker }) => {
  let manifestRequestCount = 0
  worker.use(
    http.get('/backlit/manifest', () => {
      manifestRequestCount += 1
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    })
  )
  const firstMount = createBacklitTestProvider()
  const screen = await render(
    <DefaultShell>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: firstMount.Provider }
  )

  await expect.element(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
  await userEvent.click(page.getByRole('button', { name: 'Toggle sidebar' }))
  await expect.element(page.getByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()

  await screen.unmount()

  const secondMount = createBacklitTestProvider()
  await render(
    <DefaultShell>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: secondMount.Provider }
  )

  await expect.element(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
  await expect.poll(() => manifestRequestCount).toBe(2)
})

test('DefaultShell writes nothing to browser storage when toggling the sidebar', async ({
  worker,
}) => {
  localStorage.clear()
  sessionStorage.clear()
  onTestFinished(() => {
    localStorage.clear()
    sessionStorage.clear()
  })
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    })
  )
  const { Provider } = createBacklitTestProvider()

  await render(
    <DefaultShell>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  await userEvent.click(page.getByRole('button', { name: 'Toggle sidebar' }))

  expect(localStorage.length).toBe(0)
  expect(sessionStorage.length).toBe(0)
  await manifestRequested.promise
})

test('DefaultShell keeps an uncontrolled sidebar closed across a navigation', async ({
  worker,
}) => {
  worker.resetHandlers(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        { ...appManifest, home: { resource: 'invoices', view: 'index' } },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/views/invoices/index', () =>
      HttpResponse.json(
        {
          ...successResponse,
          content: [
            { kind: 'note', title: 'All invoices' },
            { kind: 'navLink', label: 'Go to customers', to: '/customers/index' },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/views/customers/index', () =>
      HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'All customers' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  function NavLink({ node }: { node: { to: string; label: string } }) {
    const { Link } = useRouter()
    return <Link to={node.to}>{node.label}</Link>
  }
  const { Provider } = createBacklitTestProvider({
    components: {
      note: ({ node }) => <h2>{node.title}</h2>,
      navLink: NavLink,
    },
  })

  await render(
    <DefaultShell>
      <BacklitView />
    </DefaultShell>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('heading', { name: 'All invoices' })).toBeVisible()
  await userEvent.click(page.getByRole('button', { name: 'Toggle sidebar' }))
  await expect.element(page.getByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()

  await userEvent.click(page.getByRole('link', { name: 'Go to customers' }))

  await expect.element(page.getByRole('heading', { name: 'All customers' })).toBeVisible()
  await expect.element(page.getByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
  await expect
    .element(page.elementLocator(elementBySlot('shell')))
    .toHaveAttribute('data-sidebar-open', 'false')
})

test('DefaultShell toggles its internal sidebar state when onSidebarOpenChange is passed without sidebarOpen', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    })
  )
  const { Provider } = createBacklitTestProvider()

  await render(
    <DefaultShell onSidebarOpenChange={() => {}}>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  await userEvent.click(page.getByRole('button', { name: 'Toggle sidebar' }))

  await expect.element(page.getByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
  await manifestRequested.promise
})

test('DefaultShell calls onSidebarOpenChange with the next open state when sidebarOpen is omitted', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    })
  )
  const { Provider } = createBacklitTestProvider()
  const onSidebarOpenChange = vi.fn()

  await render(
    <DefaultShell onSidebarOpenChange={onSidebarOpenChange}>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  await userEvent.click(page.getByRole('button', { name: 'Toggle sidebar' }))

  expect(onSidebarOpenChange).toHaveBeenCalledExactlyOnceWith(false)
  await manifestRequested.promise
})

test('DefaultShell hides the sidebar when controlled sidebarOpen is false', async ({ worker }) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    })
  )
  const { Provider } = createBacklitTestProvider()

  await render(
    <DefaultShell sidebarOpen={false}>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
  await expect
    .element(page.getByRole('button', { name: 'Toggle sidebar' }))
    .toHaveAttribute('aria-expanded', 'false')
  await manifestRequested.promise
})

test('DefaultShell calls onSidebarOpenChange with true when toggling a closed controlled sidebar', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    })
  )
  const { Provider } = createBacklitTestProvider()
  const onSidebarOpenChange = vi.fn()

  await render(
    <DefaultShell sidebarOpen={false} onSidebarOpenChange={onSidebarOpenChange}>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  await userEvent.click(page.getByRole('button', { name: 'Toggle sidebar' }))

  expect(onSidebarOpenChange).toHaveBeenCalledExactlyOnceWith(true)
  await manifestRequested.promise
})

test('DefaultShell calls onSidebarOpenChange with false when toggling an open controlled sidebar', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    })
  )
  const { Provider } = createBacklitTestProvider()
  const onSidebarOpenChange = vi.fn()

  await render(
    <DefaultShell sidebarOpen={true} onSidebarOpenChange={onSidebarOpenChange}>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  await userEvent.click(page.getByRole('button', { name: 'Toggle sidebar' }))

  expect(onSidebarOpenChange).toHaveBeenCalledExactlyOnceWith(false)
  await manifestRequested.promise
})

test('DefaultShell keeps a controlled sidebar closed when toggled without a parent update', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    })
  )
  const { Provider } = createBacklitTestProvider()

  await render(
    <DefaultShell sidebarOpen={false} onSidebarOpenChange={() => {}}>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  await userEvent.click(page.getByRole('button', { name: 'Toggle sidebar' }))

  await expect.element(page.getByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
  await manifestRequested.promise
})

test('DefaultShell hides the sidebar when its parent sets controlled sidebarOpen to false', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    })
  )
  const { Provider } = createBacklitTestProvider()
  let isOpen = true
  const screen = await render(
    <DefaultShell
      sidebarOpen={isOpen}
      onSidebarOpenChange={(nextOpen) => {
        isOpen = nextOpen
      }}
    >
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('navigation', { name: 'Main' })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Toggle sidebar' }))
  await screen.rerender(
    <DefaultShell
      sidebarOpen={isOpen}
      onSidebarOpenChange={(nextOpen) => {
        isOpen = nextOpen
      }}
    >
      <h1>Invoices</h1>
    </DefaultShell>
  )

  await expect.element(page.getByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
  await manifestRequested.promise
})

test('DefaultShell shows the sidebar when its parent sets controlled sidebarOpen to true', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  worker.use(
    http.get('/backlit/manifest', () => {
      manifestRequested.resolve(undefined)
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    })
  )
  const { Provider } = createBacklitTestProvider()
  let isOpen = false
  const screen = await render(
    <DefaultShell
      sidebarOpen={isOpen}
      onSidebarOpenChange={(nextOpen) => {
        isOpen = nextOpen
      }}
    >
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()

  await userEvent.click(page.getByRole('button', { name: 'Toggle sidebar' }))
  await screen.rerender(
    <DefaultShell
      sidebarOpen={isOpen}
      onSidebarOpenChange={(nextOpen) => {
        isOpen = nextOpen
      }}
    >
      <h1>Invoices</h1>
    </DefaultShell>
  )

  await expect.element(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
  await manifestRequested.promise
})

test('DefaultShell shows a sidebar skeleton with loading status and stable data-slot names while the manifest loads', async ({
  worker,
}) => {
  const manifestRequested = Promise.withResolvers<undefined>()
  const pendingManifest = Promise.withResolvers<undefined>()
  onTestFinished(() => {
    pendingManifest.resolve(undefined)
  })
  worker.use(
    http.get('/backlit/manifest', async () => {
      manifestRequested.resolve(undefined)
      await pendingManifest.promise
      return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
    })
  )
  const { Provider } = createBacklitTestProvider()

  await render(
    <DefaultShell>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  const sidebar = page.getByRole('navigation', { name: 'Main' })
  const status = page.getByRole('status', { name: 'Loading navigation' })
  await expect.element(sidebar).toHaveAttribute('data-slot', 'shell-sidebar')
  await expect.element(sidebar).toHaveAttribute('aria-busy', 'true')
  await expect.element(status).toBeVisible()
  await expect.element(status).toHaveAttribute('data-slot', 'shell-sidebar-skeleton')
  expect(elementsBySlot('skeleton').length).toBeGreaterThan(0)
  await manifestRequested.promise
})

test('DefaultShell replaces the sidebar skeleton with manifest entries once the manifest loads', async ({
  worker,
}) => {
  const pendingManifest = Promise.withResolvers<undefined>()
  onTestFinished(() => {
    pendingManifest.resolve(undefined)
  })
  worker.use(
    http.get('/backlit/manifest', async () => {
      await pendingManifest.promise
      return HttpResponse.json(
        {
          ...appManifest,
          navigation: [
            { label: 'Invoices', to: { resource: 'invoices', view: 'index' } },
            { label: 'Customers', to: { resource: 'customers', view: 'index' } },
          ],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createBacklitTestProvider()

  await render(
    <DefaultShell>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('status', { name: 'Loading navigation' })).toBeVisible()

  pendingManifest.resolve(undefined)

  const sidebar = page.getByRole('navigation', { name: 'Main' })
  await expect
    .element(page.getByRole('status', { name: 'Loading navigation' }))
    .not.toBeInTheDocument()
  await expect.element(sidebar).not.toHaveAttribute('aria-busy')
  await expect.element(sidebar.getByRole('link', { name: 'Invoices' })).toBeVisible()
  await expect.element(sidebar.getByRole('link', { name: 'Customers' })).toBeVisible()
})

test('DefaultShell hides the sidebar skeleton when the manifest fails to load', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        { ...errorResponse, status: 500, message: 'Manifest unavailable' },
        { status: 500, headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  const { Provider } = createBacklitTestProvider()

  await render(
    <DefaultShell>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  await expect
    .element(page.getByRole('status', { name: 'Loading navigation' }))
    .not.toBeInTheDocument()
  await expect
    .element(page.getByRole('navigation', { name: 'Main' }))
    .not.toHaveAttribute('aria-busy')
})

test('DefaultShell activates the progress bar while a Backlit view request is pending and clears it when settled', async ({
  worker,
}) => {
  const viewRequested = Promise.withResolvers<undefined>()
  const pendingView = Promise.withResolvers<undefined>()
  onTestFinished(() => {
    pendingView.resolve(undefined)
  })
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        {
          ...appManifest,
          home: { resource: 'invoices', view: 'index' },
          navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/views/invoices/index', async () => {
      viewRequested.resolve(undefined)
      await pendingView.promise
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'All invoices' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createBacklitTestProvider({
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })

  await render(
    <DefaultShell>
      <BacklitView />
    </DefaultShell>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('link', { name: 'Invoices' })).toBeVisible()
  await viewRequested.promise
  const progressBar = page.elementLocator(elementBySlot('progress-bar'))
  await expect.element(progressBar).toHaveAttribute('data-active', 'true')

  pendingView.resolve(undefined)

  await expect.element(page.getByRole('heading', { name: 'All invoices' })).toBeVisible()
  await expect.element(progressBar).toHaveAttribute('data-active', 'false')
})

test('DefaultShell sets aria-busy="true" on the content panel while a Backlit view request is pending and clears it when settled', async ({
  worker,
}) => {
  const viewRequested = Promise.withResolvers<undefined>()
  const pendingView = Promise.withResolvers<undefined>()
  onTestFinished(() => {
    pendingView.resolve(undefined)
  })
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        {
          ...appManifest,
          home: { resource: 'invoices', view: 'index' },
          navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    ),
    http.get('/backlit/views/invoices/index', async () => {
      viewRequested.resolve(undefined)
      await pendingView.promise
      return HttpResponse.json(
        { ...successResponse, content: [{ kind: 'note', title: 'All invoices' }] },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    })
  )
  const { Provider } = createBacklitTestProvider({
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })

  await render(
    <DefaultShell>
      <BacklitView />
    </DefaultShell>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('link', { name: 'Invoices' })).toBeVisible()
  await viewRequested.promise
  const panel = page.getByRole('main')
  await expect.element(panel).toHaveAttribute('aria-busy', 'true')

  pendingView.resolve(undefined)

  await expect.element(page.getByRole('heading', { name: 'All invoices' })).toBeVisible()
  await expect.element(panel).not.toHaveAttribute('aria-busy')
})

test('DefaultShell activates the progress bar while a router navigation is pending and clears it when settled', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        {
          ...appManifest,
          navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  let isNavigationPending = false
  const readNavigationPendingState = () => isNavigationPending
  const router: RouterAdapterContract = {
    ...createMemoryRouter('/'),
    useIsNavigating: readNavigationPendingState,
  }
  const { Provider } = createBacklitTestProvider({ router })

  const screen = await render(
    <DefaultShell>
      <h1>Current page</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('link', { name: 'Invoices' })).toBeVisible()
  const progressBar = page.elementLocator(elementBySlot('progress-bar'))
  await expect.element(progressBar).toHaveAttribute('data-active', 'false')

  isNavigationPending = true
  await screen.rerender(
    <DefaultShell>
      <h1>Current page</h1>
    </DefaultShell>
  )
  await expect.element(progressBar).toHaveAttribute('data-active', 'true')

  isNavigationPending = false
  await screen.rerender(
    <DefaultShell>
      <h1>Current page</h1>
    </DefaultShell>
  )
  await expect.element(progressBar).toHaveAttribute('data-active', 'false')
})

test('DefaultShell sets aria-busy="true" on the content panel while a router navigation is pending and clears it when settled', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        {
          ...appManifest,
          navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  let isNavigationPending = false
  const readNavigationPendingState = () => isNavigationPending
  const router: RouterAdapterContract = {
    ...createMemoryRouter('/'),
    useIsNavigating: readNavigationPendingState,
  }
  const { Provider } = createBacklitTestProvider({ router })

  const screen = await render(
    <DefaultShell>
      <h1>Current page</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('link', { name: 'Invoices' })).toBeVisible()
  const panel = page.getByRole('main')
  await expect.element(panel).not.toHaveAttribute('aria-busy')

  isNavigationPending = true
  await screen.rerender(
    <DefaultShell>
      <h1>Current page</h1>
    </DefaultShell>
  )
  await expect.element(panel).toHaveAttribute('aria-busy', 'true')

  isNavigationPending = false
  await screen.rerender(
    <DefaultShell>
      <h1>Current page</h1>
    </DefaultShell>
  )
  await expect.element(panel).not.toHaveAttribute('aria-busy')
})

test('DefaultShell keeps the old page visible and interactive while a router navigation is pending', async ({
  worker,
}) => {
  worker.use(
    http.get('/backlit/manifest', () =>
      HttpResponse.json(
        {
          ...appManifest,
          navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
        },
        { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
      )
    )
  )
  let isNavigationPending = false
  const readNavigationPendingState = () => isNavigationPending
  const router: RouterAdapterContract = {
    ...createMemoryRouter('/'),
    useIsNavigating: readNavigationPendingState,
  }
  const { Provider } = createBacklitTestProvider({ router })
  const onKeepWorkingClick = vi.fn()

  const screen = await render(
    <DefaultShell>
      <h1>Current page</h1>
      <button type="button" onClick={onKeepWorkingClick}>
        Keep working
      </button>
    </DefaultShell>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('link', { name: 'Invoices' })).toBeVisible()
  isNavigationPending = true
  await screen.rerender(
    <DefaultShell>
      <h1>Current page</h1>
      <button type="button" onClick={onKeepWorkingClick}>
        Keep working
      </button>
    </DefaultShell>
  )
  const main = page.getByRole('main')
  await expect.element(main).toHaveAttribute('aria-busy', 'true')

  await expect.element(main.getByRole('heading', { name: 'Current page' })).toBeVisible()
  await userEvent.click(main.getByRole('button', { name: 'Keep working' }))
  expect(onKeepWorkingClick).toHaveBeenCalledTimes(1)
})

test.for([
  { theme: 'light', isDark: false },
  { theme: 'dark', isDark: true },
] as const)(
  'DefaultShell has no axe-core violations in $theme mode when loaded',
  async ({ isDark }, { worker }) => {
    document.documentElement.classList.toggle('dark', isDark)
    onTestFinished(() => {
      document.documentElement.classList.remove('dark')
    })
    worker.use(
      http.get('/backlit/manifest', () =>
        HttpResponse.json(
          {
            ...appManifest,
            title: 'Acme admin',
            navigation: [
              { label: 'Invoices', to: { resource: 'invoices', view: 'index' } },
              { label: 'Customers', to: { resource: 'customers', view: 'index' } },
            ],
          },
          { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
        )
      )
    )
    const { Provider } = createBacklitTestProvider()

    await render(
      <DefaultShell
        transformNavigation={(entries) => [...entries, { label: 'Reports', to: '/reports' }]}
      >
        <h1>Invoices</h1>
      </DefaultShell>,
      { wrapper: Provider }
    )
    await expect.element(page.getByRole('link', { name: 'Reports' })).toBeVisible()

    expect(await axeViolations()).toEqual([])
  }
)

test.for([
  { theme: 'light', isDark: false },
  { theme: 'dark', isDark: true },
] as const)(
  'DefaultShell has no axe-core violations in $theme mode while the manifest loads',
  async ({ isDark }, { worker }) => {
    document.documentElement.classList.toggle('dark', isDark)
    const manifestRequested = Promise.withResolvers<undefined>()
    const pendingManifest = Promise.withResolvers<undefined>()
    onTestFinished(() => {
      pendingManifest.resolve(undefined)
      document.documentElement.classList.remove('dark')
    })
    worker.use(
      http.get('/backlit/manifest', async () => {
        manifestRequested.resolve(undefined)
        await pendingManifest.promise
        return HttpResponse.json(appManifest, { headers: { 'content-type': BACKLIT_MEDIA_TYPE } })
      })
    )
    const { Provider } = createBacklitTestProvider()

    await render(
      <DefaultShell>
        <h1>Invoices</h1>
      </DefaultShell>,
      { wrapper: Provider }
    )
    await expect.element(page.getByRole('status', { name: 'Loading navigation' })).toBeVisible()
    await manifestRequested.promise

    expect(await axeViolations()).toEqual([])
  }
)

test.for([
  { theme: 'light', isDark: false },
  { theme: 'dark', isDark: true },
] as const)(
  'DefaultShell has no axe-core violations in $theme mode with the sidebar closed',
  async ({ isDark }, { worker }) => {
    document.documentElement.classList.toggle('dark', isDark)
    onTestFinished(() => {
      document.documentElement.classList.remove('dark')
    })
    worker.use(
      http.get('/backlit/manifest', () =>
        HttpResponse.json(
          { ...appManifest, title: 'Acme admin' },
          { headers: { 'content-type': BACKLIT_MEDIA_TYPE } }
        )
      )
    )
    const { Provider } = createBacklitTestProvider()

    await render(
      <DefaultShell sidebarOpen={false}>
        <h1>Invoices</h1>
      </DefaultShell>,
      { wrapper: Provider }
    )
    await expect
      .element(page.getByRole('banner').getByText('Acme admin', { exact: true }))
      .toBeVisible()

    expect(await axeViolations()).toEqual([])
  }
)
