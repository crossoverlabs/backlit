import type { Slot as SlotNodes, ZoneNode } from '@usebacklit/protocol'
import type React from 'react'
import { onTestFinished, vi } from 'vitest'

import {
  BacklitProvider,
  Slot,
  useManifest,
  useRefresh,
  useView,
  useViewAddress,
  useZone,
  type ComponentRegistry,
  type RefreshTarget,
} from '../../src/main.ts'
import { createMemoryRouter } from '../../src/routers/memory_router.ts'
import { NoteBlock } from './blocks.tsx'
import { BACKLIT_MEDIA_TYPE, MANIFEST } from './manifest.ts'

/** A `success` response with `content`. */
export function success(content: SlotNodes): unknown {
  return { backlit: '0.4.0', type: 'success', status: 200, content }
}

/** An error response from a Backlit server. */
export function errorResponse(status: number, message?: string): unknown {
  return message === undefined
    ? { backlit: '0.4.0', type: 'error', status }
    : { backlit: '0.4.0', type: 'error', status, message }
}

/** The URL and start time of a request to the test server. */
export type RecordedRequest = {
  url: string
  startedAtMilliseconds: number
}

type TestResponse = { kind: 'body'; status: number; body: unknown } | { kind: 'offline' }

/**
 * Record requests and return the response configured for each URL.
 * Tests can delay responses and then send them in request order.
 */
export function createTestServer(
  responseBodies: Record<string, unknown> = {},
  endpoint = '/backlit'
) {
  const responsesByUrl = new Map<string, TestResponse>([
    [`${endpoint}/manifest`, { kind: 'body', status: 200, body: MANIFEST }],
    ...Object.entries(responseBodies).map(([url, body]): [string, TestResponse] => [
      url,
      { kind: 'body', status: 200, body },
    ]),
  ])
  const requestedUrls: string[] = []
  const recordedRequests: RecordedRequest[] = []
  const pendingResponsesByUrl = new Map<string, (() => void)[]>()

  const fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    requestedUrls.push(url)
    recordedRequests.push({ url, startedAtMilliseconds: Date.now() })

    return new Promise<Response>((resolve, reject) => {
      const respond = () => {
        const entry = responsesByUrl.get(url)
        if (entry === undefined) {
          resolve(new Response(null, { status: 404 }))
          return
        }
        if (entry.kind === 'offline') {
          reject(new TypeError('Failed to fetch'))
          return
        }
        resolve(
          new Response(JSON.stringify(entry.body), {
            status: entry.status,
            headers: { 'content-type': BACKLIT_MEDIA_TYPE },
          })
        )
      }

      const queue = pendingResponsesByUrl.get(url)
      if (queue === undefined) {
        respond()
        return
      }
      queue.push(respond)
      init?.signal?.addEventListener('abort', () => {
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
    requestedUrls,
    recordedRequests,
    /** Set the response for subsequent requests to this URL. */
    setResponse(url: string, body: unknown, status = 200) {
      responsesByUrl.set(url, { kind: 'body', status, body })
    },
    /** Sets `url` to fail with a Backlit `error` response of `status` and optional `message`. */
    setErrorResponse(url: string, status: number, message?: string) {
      responsesByUrl.set(url, { kind: 'body', status, body: errorResponse(status, message) })
    },
    /** Sets `url` to reject with a network error (no HTTP response). */
    simulateNetworkError(url: string) {
      responsesByUrl.set(url, { kind: 'offline' })
    },
    /** Delay responses for this URL. */
    delayResponses(url: string) {
      pendingResponsesByUrl.set(url, pendingResponsesByUrl.get(url) ?? [])
    },
    /** Respond to the oldest pending request and keep delaying later responses. */
    sendNextResponse(url: string) {
      pendingResponsesByUrl.get(url)?.shift()?.()
    },
    /** Send all pending responses and stop delaying new ones. */
    resumeResponses(url: string) {
      const queue = pendingResponsesByUrl.get(url)
      pendingResponsesByUrl.delete(url)
      while (queue !== undefined && queue.length > 0) {
        queue.shift()?.()
      }
    },
    /** Return requests for this URL. */
    requestsForUrl(url: string) {
      return recordedRequests.filter((request) => request.url === url)
    },
  }
}

/** Turns on the fake clock until the end of the test. */
export function startFakeClock(): void {
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
}

/**
 * Moves the fake clock by `ms`, then yields one task of the browser, so that
 * React renders what a timer at the end of `ms` changed before the test
 * checks the page.
 */
export async function moveClock(ms: number): Promise<void> {
  await vi.advanceTimersByTimeAsync(ms)
  await vi.advanceTimersByTimeAsync(0)
}

/**
 * Start the test router at `initialPath`. Register the note block and use
 * `/backlit` unless the test overrides these defaults.
 */
export function createBacklitTestProvider(
  initialPath: string,
  props: {
    endpoint?: string
    fetch?: typeof globalThis.fetch
    slowAfterMilliseconds?: number
    basePath?: string
    components?: ComponentRegistry
  } = {}
) {
  const router = createMemoryRouter(initialPath)
  const { components = { note: NoteBlock }, ...rest } = props

  function Provider({ children }: { children: React.ReactNode }) {
    return (
      <BacklitProvider router={router} endpoint="/backlit" components={components} {...rest}>
        {children}
      </BacklitProvider>
    )
  }

  return { Provider }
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

/** Shows the state and the content of the view of the current location. */
export function ViewProbe(): React.ReactElement {
  const { content, state } = useView(useViewAddress())
  return (
    <section aria-label="View">
      <p>view state: {state}</p>
      <Slot nodes={content} />
    </section>
  )
}

/** Shows the state and the content of the zone `node`. */
export function ZoneProbe({ node }: { node: ZoneNode }): React.ReactElement {
  const { content, state } = useZone(node)
  return (
    <section aria-label="Zone">
      <p>zone state: {state}</p>
      <Slot nodes={content} />
    </section>
  )
}

/** A button that calls `useRefresh()` with `target` when clicked. */
export function RefreshButton({
  label,
  target,
}: {
  label: string
  target?: RefreshTarget
}): React.ReactElement {
  const refresh = useRefresh()
  return (
    <button type="button" onClick={() => void refresh(target)}>
      {label}
    </button>
  )
}
