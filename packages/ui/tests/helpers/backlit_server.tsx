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

/** One recorded request to the fake server with its timestamp. */
export type ServerCall = {
  url: string
  startedAtMilliseconds: number
}

type ServerAnswer = { kind: 'body'; status: number; body: unknown } | { kind: 'offline' }

/**
 * A fake Backlit server behind a function with the shape of `fetch`, at
 * `endpoint`. It answers `<endpoint>/manifest` with the manifest of the fake
 * app, and each other path from `answers` with a Backlit response. A path with
 * no answer gets `404`. It holds each request of a path that the test gives to
 * `hold`, until `release` is called or the request is aborted. Each URL that
 * it gets goes into `calls` (and with its timestamp into `recorded`).
 */
export function fakeServer(answers: Record<string, unknown> = {}, endpoint = '/backlit') {
  const table = new Map<string, ServerAnswer>([
    [`${endpoint}/manifest`, { kind: 'body', status: 200, body: MANIFEST }],
    ...Object.entries(answers).map(([url, body]): [string, ServerAnswer] => [
      url,
      { kind: 'body', status: 200, body },
    ]),
  ])
  const calls: string[] = []
  const recorded: ServerCall[] = []
  const pendingResponsesByUrl = new Map<string, (() => void)[]>()

  const fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    calls.push(url)
    recorded.push({ url, startedAtMilliseconds: Date.now() })

    return new Promise<Response>((resolve, reject) => {
      const respond = () => {
        const entry = table.get(url)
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
    calls,
    recorded,
    /** Sets the next Backlit response of `url`. */
    set(url: string, body: unknown, status = 200) {
      table.set(url, { kind: 'body', status, body })
    },
    /** Sets `url` to fail with a Backlit `error` response of `status` and optional `message`. */
    fail(url: string, status: number, message?: string) {
      table.set(url, { kind: 'body', status, body: errorResponse(status, message) })
    },
    /** Sets `url` to reject with a network error (no HTTP response). */
    offline(url: string) {
      table.set(url, { kind: 'offline' })
    },
    /** Holds each next request of `url` until `release` or abort. */
    hold(url: string) {
      pendingResponsesByUrl.set(url, pendingResponsesByUrl.get(url) ?? [])
    },
    /** Releases the oldest held request of `url` and stops holding if `drain` is false. */
    release(url: string) {
      pendingResponsesByUrl.get(url)?.shift()?.()
    },
    /** Stops holding future requests of `url` and releases any waiting ones. */
    unhold(url: string) {
      const queue = pendingResponsesByUrl.get(url)
      pendingResponsesByUrl.delete(url)
      while (queue !== undefined && queue.length > 0) {
        queue.shift()?.()
      }
    },
    /** Returns the recorded calls matching `url`. */
    callsOf(url: string) {
      return recorded.filter((call) => call.url === url)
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
 * A `BacklitProvider` with the memory router at `path`, the endpoint
 * `/backlit` unless `props` gives another, and the `note` block. It gives
 * the provider only the props of `props`, so a prop that the test leaves out
 * takes its default.
 */
export function backlitAt(
  path: string,
  props: {
    endpoint?: string
    fetch?: typeof globalThis.fetch
    slowAfterMilliseconds?: number
    basePath?: string
    components?: ComponentRegistry
  } = {}
) {
  const router = createMemoryRouter(path)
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
