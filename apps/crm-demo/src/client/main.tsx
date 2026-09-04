import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Link,
  Outlet,
  redirect,
  useParams,
  createRoute,
  createRouter,
  RouterProvider,
  useRouterState,
  createRootRoute,
} from '@tanstack/react-router'

import { FolderOpenIcon } from 'lucide-react'
import {
  Empty,
  EmptyTitle,
  EmptyMedia,
  EmptyHeader,
  EmptyDescription,
} from '@backlit/design-system'
import {
  BacklitApp,
  BacklitShell,
  BacklitViewPage,
  parseSearchParams,
  BacklitViewDialogs,
  stringifySearchParams,
} from '@backlit/ui'
import type {
  SearchParams,
  DialogRequest,
  LinkComponent,
  NavigateFunction,
  SearchParamsAdapter,
} from '@backlit/ui/types'

import { LoginPage } from './login_page.tsx'
import { logout, currentAgent } from './session.ts'

declare module '@tanstack/react-router' {
  interface HistoryState {
    /** The views open over the current page, bottom first. */
    backlitDialogs?: DialogRequest[]
  }
}

import './app.css'

/*
 * The CRM host. The router has two halves: the sign-in page, which is plain
 * React, and the app layout, which checks the session and then hands the
 * Backlit shell and pages the same code-based routes the other demos use.
 */

const toTail = (args: string[] | undefined) =>
  args === undefined || args.length === 0 ? '' : `/${args.map(encodeURIComponent).join('/')}`

const fromTail = (splat: string | undefined) =>
  splat === undefined || splat === '' ? undefined : splat.split('/').map(decodeURIComponent)

const link: LinkComponent = ({ resource, view, args, children, className }) =>
  args && args.length > 0 ? (
    <Link
      className={className}
      to="/$resource/$view/$"
      params={{ resource, view, _splat: toTail(args).slice(1) }}
    >
      {children}
    </Link>
  ) : (
    <Link className={className} to="/$resource/$view" params={{ resource, view }}>
      {children}
    </Link>
  )

const navigate: NavigateFunction = ({ resource, view, args, mode }) => {
  if (mode === 'modal' || mode === 'drawer') {
    const mask =
      args && args.length > 0
        ? {
            to: '/$resource/$view/$' as const,
            params: { resource, view, _splat: toTail(args).slice(1) },
            unmaskOnReload: true,
          }
        : {
            to: '/$resource/$view' as const,
            params: { resource, view },
            unmaskOnReload: true,
          }

    void router.navigate({
      to: '.',
      search: true,
      state: (previous) => ({
        ...previous,
        backlitDialogs: [
          ...(previous.backlitDialogs ?? []),
          { resource, view, ...(args && { args }), mode },
        ],
      }),
      mask,
    })
    return
  }

  if (args && args.length > 0) {
    void router.navigate({
      to: '/$resource/$view/$',
      params: { resource, view, _splat: toTail(args).slice(1) },
    })
    return
  }

  void router.navigate({ to: '/$resource/$view', params: { resource, view } })
}

const parseSearch = (searchStr: string): SearchParams => parseSearchParams(searchStr)

const stringifySearch = (search: Record<string, unknown>): string => {
  const text = stringifySearchParams(search as SearchParams)
  return text === '' ? '' : `?${text}`
}

const searchParams: SearchParamsAdapter = {
  useRead: () =>
    useRouterState({
      select: (state) => state.location.search as SearchParams,
    }),
  write: (next) => {
    void router.navigate({ to: '.', search: next as never })
  },
}

/* The root draws nothing itself. The sign-in page and the app layout are its children. */
const rootRoute = createRootRoute({
  component: () => <Outlet />,
})

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  beforeLoad: async () => {
    if ((await currentAgent()) !== null) {
      throw redirect({ to: '/' })
    }
  },
  component: LoginPage,
})

const logoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/logout',
  beforeLoad: async () => {
    await logout()
    throw redirect({ to: '/login' })
  },
})

/*
 * The app layout: a pathless route that refuses to load without a session,
 * then mounts Backlit once for everything under it.
 */
const appRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'app',
  beforeLoad: async () => {
    const agent = await currentAgent()
    if (agent === null) {
      throw redirect({ to: '/login' })
    }
    return { agent }
  },
  component: function AppLayout() {
    const { resource, view, _splat } = useParams({ strict: false })
    const args = fromTail(_splat)
    const dialogs =
      useRouterState({
        select: (state) => state.location.state.backlitDialogs,
      }) ?? []

    return (
      <BacklitApp
        baseUrl="/api"
        locale="en-IN"
        timeZone="Asia/Kolkata"
        link={link}
        navigate={navigate}
        searchParams={searchParams}
      >
        <BacklitShell
          {...(resource && { resource })}
          {...(view && { view })}
          {...(args && { args })}
        >
          <Outlet />
          <BacklitViewDialogs targets={dialogs} onClose={() => router.history.back()} />
        </BacklitShell>
      </BacklitApp>
    )
  },
})

const indexRoute = createRoute({
  getParentRoute: () => appRoute,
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

const viewRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/$resource/$view/$',
  component: function SplatViewRoute() {
    const { resource, view, _splat } = viewRoute.useParams()
    const args = fromTail(_splat)
    return <BacklitViewPage resource={resource} view={view} {...(args && { args })} />
  },
})

const bareViewRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/$resource/$view',
  component: function BareViewRoute() {
    const { resource, view } = bareViewRoute.useParams()
    return <BacklitViewPage resource={resource} view={view} />
  },
})

const routeTree = rootRoute.addChildren([
  loginRoute,
  logoutRoute,
  appRoute.addChildren([indexRoute, viewRoute, bareViewRoute]),
])
const router = createRouter({ routeTree, parseSearch, stringifySearch })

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
    <RouterProvider router={router} />
  </StrictMode>
)
