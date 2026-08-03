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
import { BacklitApp, BacklitCollectionPage, BacklitRowPage, BacklitShell } from '@backlit/ui'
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
const link: LinkComponent = ({ resource, view, rowId, children, className }) =>
  rowId === undefined ? (
    <Link className={className} params={{ resource, view }} to="/$resource/$view">
      {children}
    </Link>
  ) : (
    // A row view's address ends in the row ([[0093]]). Which segment that is,
    // and that it is a segment at all rather than a query parameter, is this
    // app's business — the renderer hands over identity and nothing else.
    <Link className={className} params={{ resource, view, rowId }} to="/$resource/$view/$rowId">
      {children}
    </Link>
  )

/*
 * The same job as the link, for when nothing was clicked: an action's outcome
 * says where to go and this host turns that into a navigation ([[0092]]).
 *
 * A redirect naming a row lands on that row's address, which is the half
 * [[0092]] had to carry and could not honour until row views existed.
 */
const navigate: NavigateFunction = ({ resource, view, rowId }) => {
  void (rowId === undefined
    ? router.navigate({ to: '/$resource/$view', params: { resource, view } })
    : router.navigate({ to: '/$resource/$view/$rowId', params: { resource, view, rowId } }))
}

// The shell is the root route, so it reads the address the router matched and
// hands it to Backlit ([[0065]]) — which area to draw follows from it.
const rootRoute = createRootRoute({
  component: function Root() {
    const { resource, view, rowId } = useParams({ strict: false })

    return (
      <BacklitShell
        {...(resource && { resource })}
        {...(view && { view })}
        {...(rowId && { rowId })}
      >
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

// A view about one row ([[0093]]). It is a route of its own because the address
// carries a segment more, and it renders the row page rather than the
// collection one — the two are different screens, and this route knows which it
// matched. The row reaches the page from params here, never from a path there.
const rowViewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/$resource/$view/$rowId',
  component: function RowViewRoute() {
    const { resource, view, rowId } = rowViewRoute.useParams()
    return <BacklitRowPage resource={resource} rowId={rowId} view={view} />
  },
})

const routeTree = rootRoute.addChildren([indexRoute, viewRoute, rowViewRoute])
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
