import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// The icons this application names — its navigation entries and its actions.
// The packages register what they draw for themselves, and an application
// registers its own.
import { EnvelopeSimpleIcon, PencilSimpleIcon, UsersIcon } from '@phosphor-icons/react'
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
  BacklitViewDialogs,
  BacklitViewPage,
  parseSearchParams,
  stringifySearchParams,
} from '@backlit/ui'
import type {
  DialogRequest,
  LinkComponent,
  NavigateFunction,
  SearchParams,
  SearchParamsAdapter,
} from '@backlit/ui/types'

declare module '@tanstack/react-router' {
  interface HistoryState {
    /** The views open over the current page, bottom first. */
    backlitDialogs?: DialogRequest[]
  }
}

import './app.css'
import { NewsletterPreview } from './components/newsletter_preview.tsx'

/*
 * A dialog's own URL, shown in the address bar while it is open: the view's
 * address with the dialog's search. A reload loads it for real and draws the
 * view as a page.
 */
const maskFor = ({ resource, view, args, search }: DialogRequest) =>
  args && args.length > 0
    ? {
        to: '/$resource/$view/$' as const,
        params: { resource, view, _splat: args.map(encodeURIComponent).join('/') },
        search: (search ?? {}) as never,
        unmaskOnReload: true,
      }
    : {
        to: '/$resource/$view' as const,
        params: { resource, view },
        search: (search ?? {}) as never,
        unmaskOnReload: true,
      }

/** The target of a dialog, as the entry its history state carries. */
const dialogEntry = (
  resource: string,
  view: string,
  mode: 'modal' | 'drawer',
  args: string[] | undefined,
  search: SearchParams | undefined
): DialogRequest => ({
  resource,
  view,
  ...(args && args.length > 0 && { args }),
  mode,
  ...(search && { search }),
})

const link: LinkComponent = ({
  resource,
  view,
  args,
  mode,
  search,
  children,
  className,
  ...rest
}) => {
  // The router types `target` as a plain string, so it is passed on only when
  // the control set one. Everything else the control attached goes straight
  // through ([[0179]]).
  const { target, ...anchorProps } = rest

  // A dialog link is the masked navigation `navigate` makes, drawn as an
  // anchor: the same history entry and the same mask, so the address bar and
  // a reload read the same either way.
  if (mode === 'modal' || mode === 'drawer') {
    const entry = dialogEntry(resource, view, mode, args, search)

    return (
      <Link
        {...anchorProps}
        {...(target !== undefined && { target })}
        className={className}
        to="."
        search={true}
        state={(previous) => ({
          ...previous,
          backlitDialogs: [...(previous.backlitDialogs ?? []), entry],
        })}
        mask={maskFor(entry)}
      >
        {children}
      </Link>
    )
  }

  return (
    <Link
      {...anchorProps}
      {...(target !== undefined && { target })}
      className={className}
      to={args?.length ? '/$resource/$view/$' : '/$resource/$view'}
      params={{ resource, view, _splat: args?.map(encodeURIComponent).join('/') ?? '' }}
      search={(search ?? {}) as never}
    >
      {children}
    </Link>
  )
}

const navigate: NavigateFunction = ({ resource, view, args, mode, search }) => {
  // A dialog target stays on the current location: the page underneath keeps
  // rendering, the dialog rides in history state with its own search, and the
  // address bar shows the dialog view's own URL.
  if (mode === 'modal' || mode === 'drawer') {
    const entry = dialogEntry(resource, view, mode, args, search)

    void router.navigate({
      to: '.',
      search: true,
      state: (previous) => ({
        ...previous,
        backlitDialogs: [...(previous.backlitDialogs ?? []), entry],
      }),
      mask: maskFor(entry),
    })
    return
  }

  void router.navigate({
    to: args?.length ? '/$resource/$view/$' : '/$resource/$view',
    params: { resource, view, _splat: args?.map(encodeURIComponent).join('/') ?? '' },
    search: (search ?? {}) as never,
  })
}

const EMPTY_SEARCH: SearchParams = {}

/*
 * The page reads and writes the real location. A dialog reads and writes the
 * `search` of its own entry in history state, and the mask follows it, so the
 * address bar shows the dialog's current URL and the page underneath keeps
 * its own ([[0169]]).
 */
const searchParams: SearchParamsAdapter = {
  useRead: (dialog) =>
    useRouterState({
      select: (state) =>
        dialog === undefined
          ? (state.location.search as SearchParams)
          : (state.location.state.backlitDialogs?.[dialog]?.search ?? EMPTY_SEARCH),
    }),
  write: (next, dialog) => {
    if (dialog === undefined) {
      void router.navigate({ to: '.', search: next as never })
      return
    }

    const stack = router.state.location.state.backlitDialogs ?? []
    const entry = stack[dialog]
    if (entry === undefined) {
      return
    }

    const updated: DialogRequest = { ...entry, search: next }
    void router.navigate({
      to: '.',
      search: true,
      state: (previous) => ({
        ...previous,
        backlitDialogs: stack.map((member, at) => (at === dialog ? updated : member)),
      }),
      mask: maskFor(updated),
    })
  },
}

const rootRoute = createRootRoute({
  component: function Root() {
    const { resource, view, _splat } = useParams({ strict: false })
    const args = _splat ? _splat.split('/').map(decodeURIComponent) : undefined
    const dialogs = useRouterState({ select: (state) => state.location.state.backlitDialogs }) ?? []
    return (
      <BacklitShell {...(resource && { resource })} {...(view && { view })} {...(args && { args })}>
        <Outlet />
        <BacklitViewDialogs targets={dialogs} onClose={() => router.history.back()} />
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
      icons={{
        'envelope-simple': EnvelopeSimpleIcon,
        'users': UsersIcon,
        // `add` is in the default set; an edit pencil is not, so it is named
        // here for the row action that uses it ([[0182]]).
        'edit': PencilSimpleIcon,
      }}
    >
      <RouterProvider router={router} />
    </BacklitApp>
  </StrictMode>
)
