import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'

import { FolderOpenIcon } from 'lucide-react'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@backlit/design-system'
import { BacklitApp, BacklitCollectionPage } from '@backlit/ui'

import { AppShell } from './shell.tsx'
import '@backlit/ui/style.css'

/*
 * The host owns the router ([[0044]]). This builds a code-based TanStack router —
 * the shell as the root route, Backlit's default collection page dropped into a
 * `$resource/$view` route — and mounts it inside `BacklitApp`, which supplies the
 * transport and registries. `BacklitApp` knows nothing of routing.
 */

const rootRoute = createRootRoute({
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
})

// The landing route, shown before a resource is picked from the navigation.
const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: () => (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <FolderOpenIcon />
        </EmptyMedia>
        <EmptyTitle>Pick a resource</EmptyTitle>
        <EmptyDescription>Choose a view from the sidebar to get started.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  ),
})

// The default view page. It reads the resource and view from the URL itself, so
// the route only needs to render it under the `$resource/$view` address.
const viewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/$resource/$view',
  component: BacklitCollectionPage,
})

const routeTree = rootRoute.addChildren([indexRoute, viewRoute])
const router = createRouter({ routeTree })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

const rootElement = document.getElementById('root')
if (!rootElement) {
  throw new Error('Missing #root element')
}

createRoot(rootElement).render(
  <StrictMode>
    <BacklitApp baseUrl="/api">
      <RouterProvider router={router} />
    </BacklitApp>
  </StrictMode>
)
