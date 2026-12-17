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
  routerWithPending,
  SHELL_MANIFEST,
  ShellLink,
  shellProvider,
  shellServer,
  withReportsEntry,
} from './helpers/shell.tsx'

test('DefaultShell renders the header, sidebar, content panel, and stable data-slot names', async () => {
  const server = shellServer()
  const { Provider } = shellProvider('/', { fetch: server.fetch })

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
  await expect.element(page.getByRole('heading', { name: 'Invoices' })).toBeVisible()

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
  await expect.element(page.elementLocator(elementBySlot('shell-logo'))).toHaveTextContent('A')
  await expect
    .element(page.elementLocator(elementBySlot('shell-logo')))
    .toHaveAttribute('aria-hidden', 'true')
  await expect.element(page.elementLocator(elementBySlot('shell-body'))).toBeVisible()
  await expect.element(page.elementLocator(elementBySlot('progress-bar'))).toBeInTheDocument()
})

test('DefaultShell shows the app name and toggle in the header, with no search, notifications or user menu', async () => {
  const server = shellServer()
  const { Provider } = shellProvider('/', { fetch: server.fetch })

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
  const server = shellServer()
  server.set('/backlit/manifest', { ...SHELL_MANIFEST, title: '' })
  const { Provider } = shellProvider('/', { fetch: server.fetch })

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
  const server = shellServer()
  const { Provider } = shellProvider('/', { fetch: server.fetch })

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

test('DefaultShell updates the active sidebar link and breadcrumb when navigating to another entry', async () => {
  const server = shellServer()
  const { Provider } = shellProvider('/', { fetch: server.fetch })

  await render(
    <DefaultShell>
      <BacklitView />
    </DefaultShell>,
    { wrapper: Provider }
  )

  const sidebar = page.getByRole('navigation', { name: 'Main' })
  const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' })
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
  await expect.element(breadcrumb.getByText('Customers', { exact: true })).toBeVisible()
  await expect.element(page.getByRole('heading', { name: 'All customers' })).toBeVisible()
})

test('DefaultShell shows no breadcrumb items when no navigation entry is active', async () => {
  const server = shellServer()
  const { Provider } = shellProvider('/settings', { fetch: server.fetch })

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

test('DefaultShell passes manifest entries through navigation so an app can add a custom page entry', async () => {
  const server = shellServer()
  const { Provider } = shellProvider('/', { fetch: server.fetch })

  await render(
    <DefaultShell navigation={withReportsEntry}>
      <h1>Workspace</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  const sidebar = page.getByRole('navigation', { name: 'Main' })
  const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' })
  await expect.element(sidebar.getByRole('link', { name: 'Invoices' })).toBeVisible()
  await expect.element(sidebar.getByRole('link', { name: 'Customers' })).toBeVisible()
  await expect.element(sidebar.getByRole('link', { name: 'Reports' })).toBeVisible()

  await userEvent.click(sidebar.getByRole('link', { name: 'Reports' }))

  await expect
    .element(sidebar.getByRole('link', { name: 'Reports' }))
    .toHaveAttribute('aria-current', 'page')
  await expect.element(breadcrumb.getByText('Reports', { exact: true })).toBeVisible()
})

test('DefaultShell hides and restores the sidebar on toggle', async () => {
  const server = shellServer()
  const { Provider } = shellProvider('/', { fetch: server.fetch })

  await render(
    <DefaultShell>
      <BacklitView />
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

  await userEvent.click(toggle)

  await expect.element(shell).toHaveAttribute('data-sidebar-open', 'true')
  await expect.element(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect.element(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
})

test('DefaultShell resets an uncontrolled sidebar after remount and writes no browser storage', async () => {
  localStorage.clear()
  sessionStorage.clear()
  onTestFinished(() => {
    localStorage.clear()
    sessionStorage.clear()
  })

  const server = shellServer()
  const firstMount = shellProvider('/', { fetch: server.fetch })
  const screen = await render(
    <DefaultShell>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: firstMount.Provider }
  )

  await expect.element(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
  await userEvent.click(page.getByRole('button', { name: 'Toggle sidebar' }))
  await expect.element(page.getByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
  expect(localStorage.length).toBe(0)
  expect(sessionStorage.length).toBe(0)

  await screen.unmount()

  const secondMount = shellProvider('/', { fetch: server.fetch })
  await render(
    <DefaultShell>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: secondMount.Provider }
  )

  await expect.element(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
  expect(localStorage.length).toBe(0)
  expect(sessionStorage.length).toBe(0)
})

test('DefaultShell keeps an uncontrolled sidebar closed across a navigation', async () => {
  const server = shellServer()
  const { Provider } = shellProvider('/', { fetch: server.fetch })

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
  await expect
    .element(
      page.getByRole('navigation', { name: 'Breadcrumb' }).getByText('Customers', { exact: true })
    )
    .toBeVisible()
})

test('DefaultShell notifies onSidebarOpenChange while still toggling internal state when sidebarOpen is omitted', async () => {
  const server = shellServer()
  const { Provider } = shellProvider('/', { fetch: server.fetch })
  const onSidebarOpenChange = vi.fn()

  await render(
    <DefaultShell onSidebarOpenChange={onSidebarOpenChange}>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  await userEvent.click(page.getByRole('button', { name: 'Toggle sidebar' }))

  await expect.element(page.getByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
  expect(onSidebarOpenChange).toHaveBeenCalledExactlyOnceWith(false)
})

test('DefaultShell respects controlled sidebarOpen and calls onSidebarOpenChange without mutating on its own', async () => {
  const server = shellServer()
  const { Provider } = shellProvider('/', { fetch: server.fetch })
  const onSidebarOpenChange = vi.fn()

  await render(
    <DefaultShell sidebarOpen={false} onSidebarOpenChange={onSidebarOpenChange}>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
  await expect
    .element(page.getByRole('button', { name: 'Toggle sidebar' }))
    .toHaveAttribute('aria-expanded', 'false')

  await userEvent.click(page.getByRole('button', { name: 'Toggle sidebar' }))

  expect(onSidebarOpenChange).toHaveBeenCalledExactlyOnceWith(true)
  await expect.element(page.getByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
})

test('DefaultShell opens and closes the sidebar when a parent controls sidebarOpen and onSidebarOpenChange', async () => {
  const server = shellServer()
  const { Provider } = shellProvider('/', { fetch: server.fetch })
  const onChange = vi.fn()

  await render(
    <ControlledShell initialOpen={true} onChange={onChange}>
      <h1>Invoices</h1>
    </ControlledShell>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('navigation', { name: 'Main' })).toBeVisible()

  await userEvent.click(page.getByRole('button', { name: 'Toggle sidebar' }))
  await expect.element(page.getByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()

  await userEvent.click(page.getByRole('button', { name: 'Toggle sidebar' }))
  await expect.element(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
  expect(onChange.mock.calls).toEqual([[false], [true]])
})

test('DefaultShell shows a sidebar skeleton while the manifest loads and replaces it with entries once loaded', async () => {
  const server = shellServer()
  server.hold('/backlit/manifest')
  const { Provider } = shellProvider('/', { fetch: server.fetch })

  await render(
    <DefaultShell>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )

  const sidebar = page.getByRole('navigation', { name: 'Main' })
  await expect.element(sidebar).toHaveAttribute('aria-busy', 'true')
  await expect.element(page.getByRole('status', { name: 'Loading navigation' })).toBeVisible()
  expect(elementsBySlot('skeleton').length).toBeGreaterThan(0)

  server.release('/backlit/manifest')

  await expect
    .element(page.getByRole('status', { name: 'Loading navigation' }))
    .not.toBeInTheDocument()
  await expect.element(sidebar).not.toHaveAttribute('aria-busy')
  await expect.element(sidebar.getByRole('link', { name: 'Invoices' })).toBeVisible()
  await expect.element(sidebar.getByRole('link', { name: 'Customers' })).toBeVisible()
})

test('DefaultShell hides the sidebar skeleton when the manifest fails to load', async () => {
  const server = shellServer()
  server.fail('/backlit/manifest', 500, 'Manifest unavailable')
  const { Provider } = shellProvider('/', { fetch: server.fetch })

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

test('DefaultShell activates the progress bar and sets aria-busy on the content panel while a Backlit request is pending', async () => {
  const server = shellServer()
  server.hold('/backlit/views/invoices/index')
  const { Provider } = shellProvider('/', { fetch: server.fetch })

  await render(
    <DefaultShell>
      <BacklitView />
    </DefaultShell>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('link', { name: 'Invoices' })).toBeVisible()
  await expect.poll(() => server.calls).toContain('/backlit/views/invoices/index')
  const progressBar = page.elementLocator(elementBySlot('progress-bar'))
  const panel = page.getByRole('main')
  await expect.element(progressBar).toHaveAttribute('data-active', 'true')
  await expect.element(panel).toHaveAttribute('aria-busy', 'true')

  server.release('/backlit/views/invoices/index')

  await expect.element(page.getByRole('heading', { name: 'All invoices' })).toBeVisible()
  await expect.element(progressBar).toHaveAttribute('data-active', 'false')
  await expect.element(panel).not.toHaveAttribute('aria-busy')
})

test('DefaultShell keeps the old page visible and interactive with aria-busy="true" and active progress bar while a navigation is pending', async () => {
  const server = shellServer()
  const { router, setPending } = routerWithPending('/')
  const { Provider } = shellProvider('/', { fetch: server.fetch, router })
  const onAction = vi.fn()

  await render(
    <DefaultShell>
      <h1>Current page</h1>
      <button type="button" onClick={onAction}>
        Keep working
      </button>
    </DefaultShell>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('link', { name: 'Invoices' })).toBeVisible()
  const progressBar = page.elementLocator(elementBySlot('progress-bar'))
  const panel = page.getByRole('main')
  await expect.element(progressBar).toHaveAttribute('data-active', 'false')
  await expect.element(panel).not.toHaveAttribute('aria-busy')

  setPending(true)

  await expect.element(progressBar).toHaveAttribute('data-active', 'true')
  await expect.element(panel).toHaveAttribute('aria-busy', 'true')
  await expect.element(page.getByRole('heading', { name: 'Current page' })).toBeVisible()
  await userEvent.click(page.getByRole('button', { name: 'Keep working' }))
  expect(onAction).toHaveBeenCalledTimes(1)

  setPending(false)

  await expect.element(progressBar).toHaveAttribute('data-active', 'false')
  await expect.element(panel).not.toHaveAttribute('aria-busy')
})

test('DefaultShell has no axe-core violations in light mode when loaded', async () => {
  const server = shellServer()
  const { Provider } = shellProvider('/', { fetch: server.fetch })

  await render(
    <DefaultShell navigation={withReportsEntry}>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )
  await expect.element(page.getByRole('link', { name: 'Reports' })).toBeVisible()

  expect(await axeViolations()).toEqual([])
})

test('DefaultShell has no axe-core violations in dark mode when loaded', async () => {
  enableDarkMode()
  const server = shellServer()
  const { Provider } = shellProvider('/', { fetch: server.fetch })

  await render(
    <DefaultShell navigation={withReportsEntry}>
      <h1>Invoices</h1>
    </DefaultShell>,
    { wrapper: Provider }
  )
  await expect.element(page.getByRole('link', { name: 'Reports' })).toBeVisible()

  expect(await axeViolations()).toEqual([])
})

test('DefaultShell has no axe-core violations in light mode while the manifest loads', async () => {
  const server = shellServer()
  server.hold('/backlit/manifest')
  const { Provider } = shellProvider('/', { fetch: server.fetch })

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
  const server = shellServer()
  server.hold('/backlit/manifest')
  const { Provider } = shellProvider('/', { fetch: server.fetch })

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
  const server = shellServer()
  const { Provider } = shellProvider('/', { fetch: server.fetch })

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
  const server = shellServer()
  const { Provider } = shellProvider('/', { fetch: server.fetch })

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
