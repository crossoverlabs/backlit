import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  createRootRoute,
  createRoute,
  createRouter,
  Link,
  Outlet,
  RouterProvider,
  useParams,
} from '@tanstack/react-router'

import { FolderOpenIcon } from 'lucide-react'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@backlit/design-system'
import { BacklitApp, BacklitCollectionPage, BacklitShell } from '@backlit/ui'
import type { LinkComponent, NavigateFunction } from '@backlit/ui/types'
import calendar from '@backlit/calendar/client'

import './app.css'

/*
 * The host owns the router ([[0044]]). This builds a code-based TanStack router —
 * Backlit's shell as the root route, its default collection page dropped into a
 * `$resource/$view` route — and mounts it inside `BacklitApp`, which supplies the
 * transport and registries. `BacklitApp` knows nothing of routing.
 *
 * The app authors no chrome ([[0066]]): the shell, the sidebar and the brand all
 * come from `@backlit/ui`, drawn from the manifest this app declared in
 * `defineApp`. What is left here is routing and the link that serves it.
 */

/*
 * The link Backlit renders through ([[0065]]). It is handed an address and turns
 * it into this app's URL, which is the whole of what Backlit knows about routing:
 * the `$resource/$view` shape lives here and nowhere in the renderer.
 */
const link: LinkComponent = ({ resource, view, children, className }) => (
  <Link className={className} params={{ resource, view }} to="/$resource/$view">
    {children}
  </Link>
)

/*
 * The same job as the link, for when nothing was clicked: an action's outcome
 * says where to go and this host turns that into a navigation ([[0092]]).
 *
 * The record a redirect names is dropped here, because this app's URL scheme has
 * nowhere to put it — `$resource/$view` is the whole of it, and a view cannot yet
 * be told which record it is about. Nothing is invented in the meantime: a param
 * no resolver can read would be an address that lies.
 */
const navigate: NavigateFunction = ({ resource, view }) => {
  void router.navigate({ to: '/$resource/$view', params: { resource, view } })
}

// The shell is the root route, so it reads the address the router matched and
// hands it to Backlit ([[0065]]) — which area to draw follows from it.
const rootRoute = createRootRoute({
  component: function Root() {
    const { resource, view } = useParams({ strict: false })

    return (
      <BacklitShell {...(resource && { resource })} {...(view && { view })}>
        <Outlet />
      </BacklitShell>
    )
  },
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

// The default view page. The route that matched holds the address, so it reads
// its own params and hands them down ([[0065]]); Backlit never sees a path.
const viewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/$resource/$view',
  component: function ViewRoute() {
    const { resource, view } = viewRoute.useParams()
    return <BacklitCollectionPage resource={resource} view={view} />
  },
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
    <BacklitApp baseUrl="/api" link={link} navigate={navigate} extensions={[calendar]}>
      <RouterProvider router={router} />
    </BacklitApp>
  </StrictMode>
)
