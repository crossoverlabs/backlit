import { expect, onTestFinished, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { BacklitView, DefaultShell } from '../src/main.ts'
import { axeViolations } from './helpers/axe.ts'
import { elementBySlot } from './helpers/slots.ts'
import {
  ControlledShell,
  elementsBySlot,
  enableDarkMode,
  createRouterWithControllablePendingState,
  SHELL_MANIFEST,
  ShellLink,
  createShellTestProvider,
  createShellTestServer,
  addReportsEntry,
} from './helpers/shell.tsx'

test('DefaultShell renders the header, sidebar, breadcrumb, and main content panel', async () => {
  const server = createShellTestServer()
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })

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

test('DefaultShell sets stable data-slot names on each loaded shell part', async () => {
  const server = createShellTestServer()
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })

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

test('DefaultShell renders the app title and aria-hidden initial logo mark from the manifest', async () => {
  const server = createShellTestServer()
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })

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

test('DefaultShell renders only the toggle control in the header, with no search, notifications or user menu', async () => {
  const server = createShellTestServer()
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })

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

test('DefaultShell omits the brand logo and title when the manifest title is empty', async () => {
  const server = createShellTestServer()
  server.setResponse('/backlit/manifest', { ...SHELL_MANIFEST, title: '' })
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })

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

test('DefaultShell shows one breadcrumb for the active navigation entry with no link and no switcher', async () => {
  const server = createShellTestServer()
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })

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

test('DefaultShell moves aria-current="page" to the clicked sidebar navigation entry', async () => {
  const server = createShellTestServer()
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })

  await render(
    <DefaultShell>
      <BacklitView />
    </DefaultShell>,
    { wrapper: Provider }
  )

  const sidebar = page.getByRole('navigation', { name: 'Main' })
  await expect
    .element(sidebar.getByRole('link', { name: 'Invoices' }))
    .toHaveAttribute('aria-current', 'page')

  await userEvent.click(sidebar.getByRole('link', { name: 'Customers' }))

  await expect
    .element(sidebar.getByRole('link', { name: 'Customers' }))
    .toHaveAttribute('aria-current', 'page')
  await expect
    .element(sidebar.getByRole('link', { name: 'Invoices' }))
    .not.toHaveAttribute('aria-current')
})

test('DefaultShell updates the breadcrumb label when navigating to another sidebar entry', async () => {
  const server = createShellTestServer()
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })

  await render(
    <DefaultShell>
      <BacklitView />
    </DefaultShell>,
    { wrapper: Provider }
  )

  const sidebar = page.getByRole('navigation', { name: 'Main' })
  const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' })
  await expect.element(breadcrumb.getByText('Invoices', { exact: true })).toBeVisible()

  await userEvent.click(sidebar.getByRole('link', { name: 'Customers' }))

  await expect.element(breadcrumb.getByText('Customers', { exact: true })).toBeVisible()
})

test('DefaultShell shows no breadcrumb items when no navigation entry is active', async () => {
  const server = createShellTestServer()
  const { Provider } = createShellTestProvider('/settings', { fetch: server.fetch })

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

test('DefaultShell passes manifest entries through transformNavigation so an app can add a custom page entry', async () => {
  const server = createShellTestServer()
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })

  await render(
    <DefaultShell transformNavigation={addReportsEntry}>
      <h1>Workspace</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  const sidebar = page.getByRole('navigation', { name: 'Main' })
  await expect.element(sidebar.getByRole('link', { name: 'Invoices' })).toBeVisible()
  await expect.element(sidebar.getByRole('link', { name: 'Customers' })).toBeVisible()
  await expect.element(sidebar.getByRole('link', { name: 'Reports' })).toBeVisible()
})

test('DefaultShell marks a custom navigation entry active in the sidebar when clicked', async () => {
  const server = createShellTestServer()
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })

  await render(
    <DefaultShell transformNavigation={addReportsEntry}>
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

test('DefaultShell updates the breadcrumb to a custom navigation entry label when clicked', async () => {
  const server = createShellTestServer()
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })

  await render(
    <DefaultShell transformNavigation={addReportsEntry}>
      <h1>Workspace</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  const sidebar = page.getByRole('navigation', { name: 'Main' })
  const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' })
  await userEvent.click(sidebar.getByRole('link', { name: 'Reports' }))

  await expect.element(breadcrumb.getByText('Reports', { exact: true })).toBeVisible()
})

test('DefaultShell hides the sidebar when the toggle button is clicked', async () => {
  const server = createShellTestServer()
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })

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
})

test('DefaultShell reopens a hidden sidebar when the toggle button is clicked again', async () => {
  const server = createShellTestServer()
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })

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
})

test('DefaultShell resets an uncontrolled sidebar to open after remount', async () => {
  const server = createShellTestServer()
  const firstMount = createShellTestProvider('/', { fetch: server.fetch })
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

  const secondMount = createShellTestProvider('/', { fetch: server.fetch })
  await render(
    <DefaultShell>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: secondMount.Provider }
  )

  await expect.element(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
})

test('DefaultShell writes nothing to browser storage when toggling the sidebar', async () => {
  localStorage.clear()
  sessionStorage.clear()
  onTestFinished(() => {
    localStorage.clear()
    sessionStorage.clear()
  })

  const server = createShellTestServer()
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })

  await render(
    <DefaultShell>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  await userEvent.click(page.getByRole('button', { name: 'Toggle sidebar' }))

  expect(localStorage.length).toBe(0)
  expect(sessionStorage.length).toBe(0)
})

test('DefaultShell keeps an uncontrolled sidebar closed across a navigation', async () => {
  const server = createShellTestServer()
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })

  await render(
    <DefaultShell>
      <ShellLink to="/customers/index" label="Go to customers" />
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

test('DefaultShell toggles its internal sidebar state when onSidebarOpenChange is passed without sidebarOpen', async () => {
  const server = createShellTestServer()
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })
  const onSidebarOpenChange = vi.fn()

  await render(
    <DefaultShell onSidebarOpenChange={onSidebarOpenChange}>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  await userEvent.click(page.getByRole('button', { name: 'Toggle sidebar' }))

  await expect.element(page.getByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
})

test('DefaultShell calls onSidebarOpenChange with the next open state when sidebarOpen is omitted', async () => {
  const server = createShellTestServer()
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })
  const onSidebarOpenChange = vi.fn()

  await render(
    <DefaultShell onSidebarOpenChange={onSidebarOpenChange}>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  await userEvent.click(page.getByRole('button', { name: 'Toggle sidebar' }))

  expect(onSidebarOpenChange).toHaveBeenCalledExactlyOnceWith(false)
})

test('DefaultShell hides the sidebar when controlled sidebarOpen is false', async () => {
  const server = createShellTestServer()
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })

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
})

test('DefaultShell calls onSidebarOpenChange with true when toggling a closed controlled sidebar', async () => {
  const server = createShellTestServer()
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })
  const onSidebarOpenChange = vi.fn()

  await render(
    <DefaultShell sidebarOpen={false} onSidebarOpenChange={onSidebarOpenChange}>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  await userEvent.click(page.getByRole('button', { name: 'Toggle sidebar' }))

  expect(onSidebarOpenChange).toHaveBeenCalledExactlyOnceWith(true)
})

test('DefaultShell calls onSidebarOpenChange with false when toggling an open controlled sidebar', async () => {
  const server = createShellTestServer()
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })
  const onSidebarOpenChange = vi.fn()

  await render(
    <DefaultShell sidebarOpen={true} onSidebarOpenChange={onSidebarOpenChange}>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  await userEvent.click(page.getByRole('button', { name: 'Toggle sidebar' }))

  expect(onSidebarOpenChange).toHaveBeenCalledExactlyOnceWith(false)
})

test('DefaultShell keeps a controlled sidebar closed when toggled without a parent update', async () => {
  const server = createShellTestServer()
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })

  await render(
    <DefaultShell sidebarOpen={false} onSidebarOpenChange={vi.fn()}>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  await userEvent.click(page.getByRole('button', { name: 'Toggle sidebar' }))

  await expect.element(page.getByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
})

test('DefaultShell hides the sidebar when its parent sets controlled sidebarOpen to false', async () => {
  const server = createShellTestServer()
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })

  await render(
    <ControlledShell initialOpen={true}>
      <h1>Invoices</h1>
    </ControlledShell>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('navigation', { name: 'Main' })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Toggle sidebar' }))

  await expect.element(page.getByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
})

test('DefaultShell shows the sidebar when its parent sets controlled sidebarOpen to true', async () => {
  const server = createShellTestServer()
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })

  await render(
    <ControlledShell initialOpen={false}>
      <h1>Invoices</h1>
    </ControlledShell>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()

  await userEvent.click(page.getByRole('button', { name: 'Toggle sidebar' }))

  await expect.element(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
})

test('DefaultShell shows a sidebar skeleton with loading status and stable data-slot names while the manifest loads', async () => {
  const server = createShellTestServer()
  server.delayResponses('/backlit/manifest')
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })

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
})

test('DefaultShell replaces the sidebar skeleton with manifest entries once the manifest loads', async () => {
  const server = createShellTestServer()
  server.delayResponses('/backlit/manifest')
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })

  await render(
    <DefaultShell>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('status', { name: 'Loading navigation' })).toBeVisible()

  server.sendNextResponse('/backlit/manifest')

  const sidebar = page.getByRole('navigation', { name: 'Main' })
  await expect
    .element(page.getByRole('status', { name: 'Loading navigation' }))
    .not.toBeInTheDocument()
  await expect.element(sidebar).not.toHaveAttribute('aria-busy')
  await expect.element(sidebar.getByRole('link', { name: 'Invoices' })).toBeVisible()
  await expect.element(sidebar.getByRole('link', { name: 'Customers' })).toBeVisible()
})

test('DefaultShell hides the sidebar skeleton when the manifest fails to load', async () => {
  const server = createShellTestServer()
  server.setErrorResponse('/backlit/manifest', 500, 'Manifest unavailable')
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })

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

test('DefaultShell activates the progress bar while a Backlit view request is pending and clears it when settled', async () => {
  const server = createShellTestServer()
  server.delayResponses('/backlit/views/invoices/index')
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })

  await render(
    <DefaultShell>
      <BacklitView />
    </DefaultShell>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('link', { name: 'Invoices' })).toBeVisible()
  await expect.poll(() => server.requestedUrls).toContain('/backlit/views/invoices/index')
  const progressBar = page.elementLocator(elementBySlot('progress-bar'))
  await expect.element(progressBar).toHaveAttribute('data-active', 'true')

  server.sendNextResponse('/backlit/views/invoices/index')

  await expect.element(page.getByRole('heading', { name: 'All invoices' })).toBeVisible()
  await expect.element(progressBar).toHaveAttribute('data-active', 'false')
})

test('DefaultShell sets aria-busy="true" on the content panel while a Backlit view request is pending and clears it when settled', async () => {
  const server = createShellTestServer()
  server.delayResponses('/backlit/views/invoices/index')
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })

  await render(
    <DefaultShell>
      <BacklitView />
    </DefaultShell>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('link', { name: 'Invoices' })).toBeVisible()
  await expect.poll(() => server.requestedUrls).toContain('/backlit/views/invoices/index')
  const panel = page.getByRole('main')
  await expect.element(panel).toHaveAttribute('aria-busy', 'true')

  server.sendNextResponse('/backlit/views/invoices/index')

  await expect.element(page.getByRole('heading', { name: 'All invoices' })).toBeVisible()
  await expect.element(panel).not.toHaveAttribute('aria-busy')
})

test('DefaultShell activates the progress bar while a router navigation is pending and clears it when settled', async () => {
  const server = createShellTestServer()
  const { router, setNavigationPending } = createRouterWithControllablePendingState('/')
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch, router })

  await render(
    <DefaultShell>
      <h1>Current page</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('link', { name: 'Invoices' })).toBeVisible()
  const progressBar = page.elementLocator(elementBySlot('progress-bar'))
  await expect.element(progressBar).toHaveAttribute('data-active', 'false')

  setNavigationPending(true)
  await expect.element(progressBar).toHaveAttribute('data-active', 'true')

  setNavigationPending(false)
  await expect.element(progressBar).toHaveAttribute('data-active', 'false')
})

test('DefaultShell sets aria-busy="true" on the content panel while a router navigation is pending and clears it when settled', async () => {
  const server = createShellTestServer()
  const { router, setNavigationPending } = createRouterWithControllablePendingState('/')
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch, router })

  await render(
    <DefaultShell>
      <h1>Current page</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('link', { name: 'Invoices' })).toBeVisible()
  const panel = page.getByRole('main')
  await expect.element(panel).not.toHaveAttribute('aria-busy')

  setNavigationPending(true)
  await expect.element(panel).toHaveAttribute('aria-busy', 'true')

  setNavigationPending(false)
  await expect.element(panel).not.toHaveAttribute('aria-busy')
})

test('DefaultShell keeps the old page visible and interactive while a router navigation is pending', async () => {
  const server = createShellTestServer()
  const { router, setNavigationPending } = createRouterWithControllablePendingState('/')
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch, router })
  const onKeepWorkingClick = vi.fn()

  await render(
    <DefaultShell>
      <h1>Current page</h1>
      <button type="button" onClick={onKeepWorkingClick}>
        Keep working
      </button>
    </DefaultShell>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('link', { name: 'Invoices' })).toBeVisible()
  setNavigationPending(true)
  const main = page.getByRole('main')
  await expect.element(main).toHaveAttribute('aria-busy', 'true')

  await expect.element(main.getByRole('heading', { name: 'Current page' })).toBeVisible()
  await userEvent.click(main.getByRole('button', { name: 'Keep working' }))
  expect(onKeepWorkingClick).toHaveBeenCalledTimes(1)
})

test('DefaultShell has no axe-core violations in light mode when loaded', async () => {
  const server = createShellTestServer()
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })

  await render(
    <DefaultShell transformNavigation={addReportsEntry}>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )
  await expect.element(page.getByRole('link', { name: 'Reports' })).toBeVisible()

  expect(await axeViolations()).toEqual([])
})

test('DefaultShell has no axe-core violations in dark mode when loaded', async () => {
  enableDarkMode()
  const server = createShellTestServer()
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })

  await render(
    <DefaultShell transformNavigation={addReportsEntry}>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )
  await expect.element(page.getByRole('link', { name: 'Reports' })).toBeVisible()

  expect(await axeViolations()).toEqual([])
})

test('DefaultShell has no axe-core violations in light mode while the manifest loads', async () => {
  const server = createShellTestServer()
  server.delayResponses('/backlit/manifest')
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })

  await render(
    <DefaultShell>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )
  await expect.element(page.getByRole('status', { name: 'Loading navigation' })).toBeVisible()

  expect(await axeViolations()).toEqual([])
})

test('DefaultShell has no axe-core violations in dark mode while the manifest loads', async () => {
  enableDarkMode()
  const server = createShellTestServer()
  server.delayResponses('/backlit/manifest')
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })

  await render(
    <DefaultShell>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )
  await expect.element(page.getByRole('status', { name: 'Loading navigation' })).toBeVisible()

  expect(await axeViolations()).toEqual([])
})

test('DefaultShell has no axe-core violations in light mode with the sidebar closed', async () => {
  const server = createShellTestServer()
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })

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
})

test('DefaultShell has no axe-core violations in dark mode with the sidebar closed', async () => {
  enableDarkMode()
  const server = createShellTestServer()
  const { Provider } = createShellTestProvider('/', { fetch: server.fetch })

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
})
