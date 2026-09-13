import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  createRootRoute,
  createRoute,
  createRouter,
  Link,
  Outlet,
  redirect,
  RouterProvider,
  useParams,
  useRouterState,
} from '@tanstack/react-router'
import {
  BacklitApp,
  BacklitShell,
  BacklitViewPage,
  parseSearchParams,
  stringifySearchParams,
} from '@backlit/ui'
import type {
  LinkComponent,
  NavigateFunction,
  SearchParams,
  SearchParamsAdapter,
} from '@backlit/ui/types'

import './app.css'
import { NewsletterPreview } from './components/newsletter_preview.tsx'

const link: LinkComponent = ({ resource, view, args, search, children, className }) => (
  <Link
    className={className}
    to={args?.length ? '/$resource/$view/$' : '/$resource/$view'}
    params={{ resource, view, _splat: args?.map(encodeURIComponent).join('/') ?? '' }}
    search={(search ?? {}) as never}
  >
    {children}
  </Link>
)

const navigate: NavigateFunction = ({ resource, view, args, search }) => {
  void router.navigate({
    to: args?.length ? '/$resource/$view/$' : '/$resource/$view',
    params: { resource, view, _splat: args?.map(encodeURIComponent).join('/') ?? '' },
    search: (search ?? {}) as never,
  })
}

const searchParams: SearchParamsAdapter = {
  useRead: () => useRouterState({ select: (state) => state.location.search as SearchParams }),
  write: (next) => {
    void router.navigate({ to: '.', search: next as never })
  },
}

const rootRoute = createRootRoute({
  component: function Root() {
    const { resource, view, _splat } = useParams({ strict: false })
    const args = _splat ? _splat.split('/').map(decodeURIComponent) : undefined
    return (
      <BacklitShell {...(resource && { resource })} {...(view && { view })} {...(args && { args })}>
        <Outlet />
      </BacklitShell>
    )
  },
})

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  beforeLoad: () => {
    throw redirect({ to: '/$resource/$view', params: { resource: 'subscribers', view: 'list' } })
  },
})

const bareViewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/$resource/$view',
  component: function View() {
    const { resource, view } = bareViewRoute.useParams()
    return <BacklitViewPage resource={resource} view={view} />
  },
})

const viewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/$resource/$view/$',
  component: function ViewWithArgs() {
    const { resource, view, _splat } = viewRoute.useParams()
    const args = _splat ? _splat.split('/').map(decodeURIComponent) : undefined
    return <BacklitViewPage resource={resource} view={view} {...(args && { args })} />
  },
})

const router = createRouter({
  routeTree: rootRoute.addChildren([indexRoute, bareViewRoute, viewRoute]),
  parseSearch: parseSearchParams,
  stringifySearch: (search) => {
    const text = stringifySearchParams(search as SearchParams)
    return text ? `?${text}` : ''
  },
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Missing #root element')

createRoot(rootElement).render(
  <StrictMode>
    <BacklitApp
      baseUrl="/api"
      locale="en-IN"
      timeZone="Asia/Kolkata"
      link={link}
      navigate={navigate}
      searchParams={searchParams}
      blocks={{ 'markdown-preview': NewsletterPreview }}
    >
      <RouterProvider router={router} />
    </BacklitApp>
  </StrictMode>
)
