/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * Test-only harness: builds a host-style TanStack router — a root route that
 * renders the given shell, and a `$resource/$view` catch-all backed by
 * BacklitViewPage — then mounts it in the app's provider stack against a mock
 * client. It stands in for what a host authors, so the tests exercise the
 * components the way a real app drives them. Not a build entry.
 */

import { useSyncExternalStore } from 'react'
import type { AnchorHTMLAttributes, ReactElement } from 'react'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
  useParams,
} from '@tanstack/react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import type { SparkAreaChart } from '@backlit/contract'

import { BacklitProvider } from '../src/provider.tsx'
import { BacklitViewPage } from '../src/pages/view_page.tsx'
import { stringifySearchParams } from '../src/search_params.ts'
import type {
  BacklitClientContract,
  IconRegistry,
  LinkComponent,
  NavigateFunction,
  SearchParams,
  SearchParamsAdapter,
} from '../src/types.ts'

/** Makes a spark area chart node with one series from a list of values. */
export function sparkAreaOf(values: number[], label = 'Trend'): SparkAreaChart {
  return {
    kind: 'spark-area',
    fields: {
      x: { kind: 'number', name: 'point', label: '' },
      series: [{ kind: 'number', name: 'value', label }],
    },
    data: values.map((value, point) => ({ point, value })),
  }
}

/**
 * The host's link. A plain anchor is enough here: the tests navigate by
 * setting the router's initial history entry, never by clicking, and an anchor
 * keeps the harness independent of how the router types its routes. It is also
 * what a host with no router would supply.
 */
/**
 * The props that name the view, and the children. The rest is what the control
 * attached — the class name, a ref, the handlers, the role and the data
 * attributes — and all of it goes on the anchor ([[0179]]).
 *
 * They are taken out by name rather than by a rest pattern, because a rest
 * pattern leaves a binding for each one and every such binding is unused here.
 */
const ADDRESS_PROPS = new Set(['resource', 'view', 'args', 'mode', 'search', 'children'])

export const testLink: LinkComponent = (props) => {
  const { resource, view, args, search, children } = props
  const tail = args === undefined || args.length === 0 ? '' : `/${args.join('/')}`
  const query = search === undefined ? '' : `?${stringifySearchParams(search)}`
  const attached = Object.fromEntries(
    Object.entries(props).filter(([name]) => !ADDRESS_PROPS.has(name))
  ) as AnchorHTMLAttributes<HTMLAnchorElement>

  return (
    <a {...attached} href={`/${resource}/${view}${tail}${query}`}>
      {children}
    </a>
  )
}

/**
 * The host's programmatic navigation. It does nothing by default, since
 * most tests render a block that never redirects; a test that cares passes its
 * own spy instead and asserts on what it was called with.
 */
export const testNavigate: NavigateFunction = () => {}

/**
 * An adapter over in-memory records, the search-state fake for tests: one
 * for the page and one per open dialog, the way a router host reads the
 * real location for the page and a history state entry for each dialog.
 */
export function testSearchParams(
  initial: SearchParams = {},
  dialogs: SearchParams[] = []
): SearchParamsAdapter & { read(dialog?: number): SearchParams } {
  let page = initial
  const stack = [...dialogs]
  const listeners = new Set<() => void>()
  const readOf = (dialog: number | undefined) =>
    dialog === undefined ? page : (stack[dialog] ?? {})

  return {
    // Not part of the adapter: how a test asserts what was written.
    read: (dialog) => readOf(dialog),
    useRead: (dialog) =>
      useSyncExternalStore(
        (listener) => {
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
        () => readOf(dialog)
      ),
    write: (next, dialog) => {
      if (dialog === undefined) {
        page = next
      } else {
        stack[dialog] = next
      }
      for (const listener of listeners) {
        listener()
      }
    },
  }
}

/** The host-side plumbing 0065 asks for: the route holds the address and passes it down. */
function ViewRoute() {
  // A loose read matches every route, so the router cannot say what comes
  // back. The projection names the two params this route declares.
  const { resource, view } = useParams({
    strict: false,
    select: (params: { resource?: string; view?: string }) => ({
      resource: params.resource ?? '',
      view: params.view ?? '',
    }),
  })

  return <BacklitViewPage resource={resource} view={view} />
}

/** A host-style router: `root` is the shell, `$resource/$view` renders the page. */
export function createTestRouter(root: () => ReactElement, path = '/') {
  const rootRoute = createRootRoute({ component: root })
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    component: () => null,
  })
  const viewRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '$resource/$view',
    component: ViewRoute,
  })

  return createRouter({
    routeTree: rootRoute.addChildren([indexRoute, viewRoute]),
    history: createMemoryHistory({ initialEntries: [path] }),
  })
}

/**
 * The one element the selector matches, or a failure that names the selector.
 *
 * Testing Library queries an accessible name or a role, and both throw when
 * nothing matches. A slot or a tag has no such query, so this gives the same
 * behaviour: a test that no longer matches fails where it looks, with the
 * selector in the message.
 */
export function elementFor(container: ParentNode, selector: string): HTMLElement {
  const element = container.querySelector<HTMLElement>(selector)

  if (element === null) {
    throw new Error(`No element matches ${selector}.`)
  }

  return element
}

/** The item at the index, or a failure that says how short the list was. */
export function itemAt<Item>(items: readonly Item[], index: number): Item {
  const item = items[index]

  if (item === undefined) {
    throw new Error(`No item at ${index} of ${items.length}.`)
  }

  return item
}

/** Renders a host router inside the app's provider stack, with a mock client. */
export function renderApp(options: {
  root: () => ReactElement
  path?: string
  client: BacklitClientContract
  /** The icons an application registers, for a test whose node names one. */
  icons?: IconRegistry
}) {
  const router = createTestRouter(options.root, options.path)
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  return render(
    <QueryClientProvider client={queryClient}>
      <BacklitProvider
        client={options.client}
        link={testLink}
        navigate={testNavigate}
        searchParams={testSearchParams()}
        {...(options.icons && { icons: options.icons })}
      >
        <RouterProvider router={router} />
      </BacklitProvider>
    </QueryClientProvider>
  )
}
