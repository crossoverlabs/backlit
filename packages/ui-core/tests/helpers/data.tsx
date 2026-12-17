import type { Slot, ViewEntryAddress, ViewTargetAddress, ZoneNode } from '@usebacklit/protocol'
import type React from 'react'
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { expect } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import {
  createMemoryRouter,
  DataProvider,
  RouterProvider,
  useManifest,
  useNavigation,
  useProgress,
  useRefresh,
  useRouter,
  useView,
  useViewAddress,
  useZone,
  useZoneRequestStatus,
  type ContentResult,
  type NavigationEntry,
  type RefreshTarget,
  type RouterAdapterContract,
  type ZoneRequestStatus,
} from '../../src/main.ts'

/** What the fake server answers to one path. */
export type Answer = {
  status?: number
  contentType?: string
  body: unknown
}

/** One call of the fake `fetch`. */
export type FetchCall = {
  url: string
  signal: AbortSignal | null
  zoneId: string | null
  startedAtMilliseconds: number
}

const BACKLIT_MEDIA_TYPE = 'application/vnd.backlit+json'

/** A `success` response with `content`. */
export function success(content: Slot): Answer {
  return {
    contentType: BACKLIT_MEDIA_TYPE,
    body: { backlit: '0.4.0', type: 'success', status: 200, content },
  }
}

/** The manifest of the fake app. Its home view is `invoices.index`. */
export const MANIFEST: Answer = {
  contentType: BACKLIT_MEDIA_TYPE,
  body: {
    backlit: '0.4.0',
    title: 'Acme admin',
    home: { resource: 'invoices', view: 'index' },
    navigation: [],
  },
}

/** Builds a manifest answer with the given navigation entries and optional home view. */
export function manifestWith(
  navigation: { label: string; to: ViewEntryAddress }[],
  home: ViewEntryAddress = { resource: 'invoices', view: 'index' }
): Answer {
  return {
    contentType: BACKLIT_MEDIA_TYPE,
    body: {
      backlit: '0.4.0',
      title: 'Acme admin',
      home,
      navigation,
    },
  }
}

/** A note block with the text `text`. The probes show its text. */
export function note(text: string): Slot[number] {
  const node: NoteNode = { kind: 'note', text }
  return node as unknown as Slot[number]
}

/** A zone node of the resource `invoices`, with the ID `name`, `content` and the args `args`. */
export function zone(name: string, content: Slot, args: string[] = ['42']): ZoneNode {
  return {
    kind: 'zone',
    id: name,
    address: { resource: 'invoices', zone: name, args },
    slots: { content },
  }
}

/**
 * A fake Backlit server behind the `fetch` that the app gives. It answers
 * each path from a table. It holds the answers of a path while the test
 * holds the path, and gives them in order on `release`. An aborted request
 * rejects with the reason of its signal, as `fetch` does. Each call goes
 * into `calls`.
 */
export function fakeServer(answers: Record<string, Answer>) {
  const table = new Map(Object.entries(answers))
  const pendingResponsesByUrl = new Map<string, (() => void)[]>()
  const calls: FetchCall[] = []

  const fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    const signal = init?.signal ?? null
    calls.push({
      url,
      signal,
      zoneId: new Headers(init?.headers).get('x-backlit-zone-id'),
      startedAtMilliseconds: Date.now(),
    })
    const answer = table.get(url)
    if (answer === undefined) {
      throw new Error(`The fake server has no answer for ${url}`)
    }

    return new Promise<Response>((resolve, reject) => {
      const respond = () => {
        resolve(
          new Response(JSON.stringify(answer.body), {
            status: answer.status ?? 200,
            headers: { 'content-type': answer.contentType ?? BACKLIT_MEDIA_TYPE },
          })
        )
      }
      const queue = pendingResponsesByUrl.get(url)
      if (queue === undefined) {
        respond()
        return
      }
      queue.push(respond)
      signal?.addEventListener('abort', () => {
        const responseIndex = queue.indexOf(respond)
        if (responseIndex === -1) {
          return
        }
        queue.splice(responseIndex, 1)
        reject(new DOMException('The request was aborted', 'AbortError'))
      })
    })
  }) as typeof globalThis.fetch

  return {
    fetch,
    calls,
    /** Changes the answer of `url` for the next requests. */
    answer(url: string, answer: Answer) {
      table.set(url, answer)
    },
    /** Holds each next request of `url` until `release`. */
    hold(url: string) {
      pendingResponsesByUrl.set(url, pendingResponsesByUrl.get(url) ?? [])
    },
    /** Answers the oldest held request of `url` that is not aborted. */
    release(url: string) {
      pendingResponsesByUrl.get(url)?.shift()?.()
    },
    /** The calls of `url`. */
    callsOf(url: string) {
      return calls.filter((call) => call.url === url)
    },
  }
}

/**
 * The memory router at `path`, and a `DataProvider` with the endpoint
 * `/backlit` and the `fetch` of `server`.
 */
export function dataAt(
  path: string,
  server: ReturnType<typeof fakeServer>,
  options: {
    slowAfterMilliseconds?: number
    basePath?: string
    router?: RouterAdapterContract
  } = {}
) {
  const { router = createMemoryRouter(path), ...dataOptions } = options

  function Provider({ children }: { children: React.ReactNode }) {
    return (
      <RouterProvider router={router}>
        <DataProvider endpoint="/backlit" fetch={server.fetch} {...dataOptions}>
          {children}
        </DataProvider>
      </RouterProvider>
    )
  }

  return { Provider }
}

/**
 * Call `delayNavigation` to simulate a router that loads the next page.
 * The current location stays visible and `usePending` returns true until
 * the test calls `completeNextNavigation`.
 */
export function createTestRouter(path: string) {
  const base = createMemoryRouter(path)
  let shouldDelayNavigation = false
  const queuedNavigations: (() => void)[] = []
  const listeners = new Set<() => void>()

  const notify = () => {
    for (const listener of listeners) {
      listener()
    }
  }
  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }
  const isPending = () => queuedNavigations.length > 0

  const router: RouterAdapterContract = {
    Link({ to, children, ...rest }) {
      const navigate = base.useNavigate()
      return (
        <a
          href={to}
          {...rest}
          onClick={(event) => {
            event.preventDefault()
            if (!shouldDelayNavigation) {
              navigate(to)
              return
            }
            queuedNavigations.push(() => {
              navigate(to)
            })
            notify()
          }}
        >
          {children}
        </a>
      )
    },
    useLocation: base.useLocation,
    useNavigate() {
      const navigate = base.useNavigate()
      return useCallback(
        (to: string, options?: { replace?: boolean }) => {
          if (!shouldDelayNavigation) {
            navigate(to, options)
            return
          }
          queuedNavigations.push(() => {
            navigate(to, options)
          })
          notify()
        },
        [navigate]
      )
    },
    usePending() {
      return useSyncExternalStore(subscribe, isPending)
    },
    useBlocker: base.useBlocker,
  }

  return {
    router,
    /** Holds each next navigation in a pending state until `release`. */
    delayNavigation() {
      shouldDelayNavigation = true
    },
    /** Completes the oldest pending navigation. */
    completeNextNavigation() {
      const navigate = queuedNavigations.shift()
      navigate?.()
      notify()
    },
  }
}

/** Shows what `useManifest` gives. */
export function ManifestProbe(): React.ReactElement {
  const { manifest, state, slow, error } = useManifest()
  return (
    <section aria-label="Manifest">
      <p>manifest: {manifest === null ? 'none' : manifest.title}</p>
      <p>manifest state: {state}</p>
      <p>manifest slow: {slow ? 'yes' : 'no'}</p>
      <p>manifest error: {JSON.stringify(error)}</p>
    </section>
  )
}

/** Shows the address that `useViewAddress` gives. */
export function ViewAddressProbe(): React.ReactElement {
  return <p>address: {JSON.stringify(useViewAddress())}</p>
}

/** Shows the state, `slow` and the error of a view or a zone named `name`. */
function Status({ name, result }: { name: string; result: ContentResult }) {
  return (
    <>
      <p>
        {name} state: {result.state}
      </p>
      <p>
        {name} slow: {result.slow ? 'yes' : 'no'}
      </p>
      <p>
        {name} error: {JSON.stringify(result.error)}
      </p>
    </>
  )
}

/** The note block of the fake server. */
type NoteNode = { kind: 'note'; text: string }

/** A block with a `content` slot, so tests can nest zones inside a block. */
type CardNode = { kind: 'card'; title: string; slots: { content: Slot } }

/** A card block that wraps `content` in its `content` slot. */
export function card(title: string, content: Slot): Slot[number] {
  const node: CardNode = { kind: 'card', title, slots: { content } }
  return node as unknown as Slot[number]
}

/** Shows each note, card and zone of `content`. */
function Content({ content }: { content: Slot }) {
  const nodes = content as (ZoneNode | NoteNode | CardNode)[]
  return (
    <>
      {nodes.map((node) =>
        node.kind === 'zone' ? (
          <ZoneProbe key={node.id} node={node} />
        ) : node.kind === 'card' ? (
          <div key={node.title}>
            <Content content={node.slots.content} />
          </div>
        ) : (
          <p key={node.text}>{node.text}</p>
        )
      )}
    </>
  )
}

/** Shows what `useZone` gives, with a button that refreshes the zone. */
function ZoneProbe({ node }: { node: ZoneNode }) {
  const result = useZone(node)
  const refresh = useRefresh()
  return (
    <section aria-label={node.id}>
      <button type="button" onClick={() => void refresh({ zones: [node.id] })}>
        Refresh {node.id}
      </button>
      <Status name={node.id} result={result} />
      <Content content={result.content} />
    </section>
  )
}

const NO_LINKS: string[] = []

/**
 * Shows what `useView` gives for the address of the location, with a link to
 * each path of `links`, and a button that refreshes the views.
 */
export function ViewProbe({ links = NO_LINKS }: { links?: string[] }): React.ReactElement {
  const result = useView(useViewAddress())
  const { Link } = useRouter()
  const refresh = useRefresh()
  return (
    <section aria-label="View">
      {links.map((to) => (
        <Link key={to} to={to}>
          Go to {to}
        </Link>
      ))}
      <button type="button" onClick={() => void refresh()}>
        Refresh view
      </button>
      <Status name="view" result={result} />
      <Content content={result.content} />
    </section>
  )
}

/** Shows what `useView` gives for a fixed `address`, under `name`. */
export function FixedViewProbe({
  name,
  address,
}: {
  name: string
  address: ViewTargetAddress
}): React.ReactElement {
  const result = useView(address)
  return (
    <section aria-label={name}>
      <Status name={name} result={result} />
      <Content content={result.content} />
    </section>
  )
}

/**
 * A button that calls `useRefresh()` with `target` on click and shows whether
 * the refresh promise is idle, pending or done.
 */
export function RefreshButton({
  label,
  target,
}: {
  label: string
  target?: RefreshTarget
}): React.ReactElement {
  const refresh = useRefresh()
  const [pendingRefreshCount, setPendingRefreshCount] = useState(0)
  const [completedRefreshCount, setCompletedRefreshCount] = useState(0)

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          setPendingRefreshCount((count) => count + 1)
          void refresh(target).then(() => {
            setPendingRefreshCount((count) => count - 1)
            setCompletedRefreshCount((count) => count + 1)
          })
        }}
      >
        {label}
      </button>
      <p>
        {label} status:{' '}
        {pendingRefreshCount > 0 ? 'pending' : completedRefreshCount > 0 ? 'done' : 'idle'}
      </p>
    </div>
  )
}

/** The path of the invoice view on the fake server. */
export const INVOICE = '/backlit/views/invoices/show/42'
/** The path of the customers view on the fake server. */
export const CUSTOMERS = '/backlit/views/customers/index'
/** The path of the zone `payments` of the invoice. */
export const PAYMENTS = '/backlit/zones/invoices/payments/42'
/** The path of the zone `activity` of the invoice. */
export const ACTIVITY = '/backlit/zones/invoices/activity/42'

/**
 * The fake server of an invoice. The invoice view shows "Invoice 42" and
 * holds the zone `payments`, and `payments` holds the zone `activity`. A
 * refresh of `payments` gives "Paid $100" and "Activity from payments". A
 * refresh of `activity` gives "Activity v2". The customers view shows
 * "Northwind".
 */
export function invoiceServer() {
  return fakeServer({
    '/backlit/manifest': MANIFEST,
    [INVOICE]: success([
      note('Invoice 42'),
      zone('payments', [note('Paid $0'), zone('activity', [note('Activity v1')])]),
    ]),
    [CUSTOMERS]: success([note('Northwind')]),
    [PAYMENTS]: success([
      zone('payments', [note('Paid $100'), zone('activity', [note('Activity from payments')])]),
    ]),
    [ACTIVITY]: success([zone('activity', [note('Activity v2')])]),
  })
}

/** Renders the invoice view at "/invoices/show/42", and waits for its content. */
export async function openInvoice(
  server: ReturnType<typeof fakeServer>,
  options: { slowAfterMilliseconds?: number } = {}
): Promise<void> {
  const { Provider } = dataAt('/invoices/show/42', server, options)
  await render(<ViewProbe />, { wrapper: Provider })
  await expect.element(page.getByText('Activity v1', { exact: true })).toBeVisible()
}

/** Clicks the button that refreshes the zone with the ID `id`. */
export async function refreshZone(id: string): Promise<void> {
  await userEvent.click(page.getByRole('button', { name: `Refresh ${id}` }))
}

/**
 * Render the view and its zone request status. Record the status and
 * failed zone IDs on each render so tests can compare object references.
 * Count clicks on the rerender button separately.
 */
export function ZoneRequestStatusViewProbe({
  records,
  links = NO_LINKS,
}: {
  records?: {
    rerenderClickCount: number
    zoneRequestStatus: ZoneRequestStatus
    failedZoneIds: string[]
  }[]
  links?: string[]
} = {}): React.ReactElement {
  const view = useView(useViewAddress())
  const { Link } = useRouter()
  const zoneRequestStatus = useZoneRequestStatus(view.content)
  const [rerenderClickCount, setRerenderClickCount] = useState(0)
  useEffect(() => {
    records?.push({
      rerenderClickCount,
      zoneRequestStatus,
      failedZoneIds: zoneRequestStatus.failedZoneIds,
    })
  })

  return (
    <section aria-label="Zone request status">
      {links.map((to) => (
        <Link key={to} to={to}>
          Go to {to}
        </Link>
      ))}
      <button
        type="button"
        onClick={() => {
          setRerenderClickCount((count) => count + 1)
        }}
      >
        Rerender probe
      </button>
      <p>rerender clicks: {rerenderClickCount}</p>
      <p>failed zone IDs: {JSON.stringify(zoneRequestStatus.failedZoneIds)}</p>
      <p>slow zone: {zoneRequestStatus.hasSlowZone ? 'yes' : 'no'}</p>
      <Content content={view.content} />
    </section>
  )
}

/** Calls `useZoneRequestStatus` directly with an empty slot, for testing outside `DataProvider`. */
export function BareZoneRequestStatusProbe(): React.ReactElement {
  const zoneRequestStatus = useZoneRequestStatus([])
  return <p>{JSON.stringify(zoneRequestStatus)}</p>
}

/**
 * Renders the current view and lets the test toggle whether `useZoneRequestStatus`
 * receives the view's content or an empty slot.
 */
export function SwitchableZoneRequestStatusProbe(): React.ReactElement {
  const view = useView(useViewAddress())
  const [shouldIncludeViewContent, setShouldIncludeViewContent] = useState(false)
  const zoneRequestStatus = useZoneRequestStatus(shouldIncludeViewContent ? view.content : [])

  return (
    <section aria-label="Switchable zone tracking">
      <button
        type="button"
        onClick={() => {
          setShouldIncludeViewContent((included) => !included)
        }}
      >
        Toggle zone tracking
      </button>
      <p>slow zone: {zoneRequestStatus.hasSlowZone ? 'yes' : 'no'}</p>
      <Content content={view.content} />
    </section>
  )
}

/** Shows the entries that `useNavigation` gives as links and JSON, plus optional extra links. */
export function NavigationProbe({
  navigation,
  links = NO_LINKS,
}: {
  navigation?: (entries: NavigationEntry[]) => NavigationEntry[]
  links?: string[]
}): React.ReactElement {
  const entries = useNavigation(navigation)
  const { Link } = useRouter()

  return (
    <section aria-label="Navigation">
      <nav aria-label="Main">
        {entries.map((entry) => (
          <Link
            key={entry.to}
            to={entry.to}
            {...(entry.active ? { 'aria-current': 'page' as const } : {})}
          >
            {entry.label}
          </Link>
        ))}
      </nav>
      {links.map((to) => (
        <Link key={to} to={to}>
          Go to {to}
        </Link>
      ))}
      <output data-testid="entries">{JSON.stringify(entries)}</output>
    </section>
  )
}

/** Shows whether `useProgress` is true or false. */
export function ProgressProbe(): React.ReactElement {
  const isBusy = useProgress()
  return <p>progress: {isBusy ? 'yes' : 'no'}</p>
}
