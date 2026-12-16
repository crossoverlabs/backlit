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
import { BACKLIT, MANIFEST } from './manifest.ts'

/** A `success` response with `content`. */
export function success(content: SlotNodes): unknown {
  return { backlit: '0.4.0', type: 'success', status: 200, content }
}

/**
 * A fake Backlit server behind a function with the shape of `fetch`, at
 * `endpoint`. It answers `<endpoint>/manifest` with the manifest of the fake
 * app, and each
 * other path from `answers` with a Backlit response. A path with no answer
 * gets `404`. It holds each request of a path that the test gives to
 * `hold`, until the request is aborted. Each URL that it gets goes into
 * `calls`.
 */
export function fakeServer(answers: Record<string, unknown> = {}, endpoint = '/backlit') {
  const table = new Map<string, unknown>([
    [`${endpoint}/manifest`, MANIFEST],
    ...Object.entries(answers),
  ])
  const calls: string[] = []
  const held = new Set<string>()

  const fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    calls.push(url)
    if (held.has(url)) {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('The request was aborted', 'AbortError'))
        })
      })
    }
    const body = table.get(url)
    if (body === undefined) {
      return new Response(null, { status: 404 })
    }
    return new Response(JSON.stringify(body), { headers: { 'content-type': BACKLIT } })
  }) as typeof globalThis.fetch

  return {
    fetch,
    calls,
    /** Sets the next Backlit response of `url`. */
    set(url: string, body: unknown) {
      table.set(url, body)
    },
    /** Holds each next request of `url`. */
    hold(url: string) {
      held.add(url)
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
    slowAfter?: number
    basePath?: string
  } = {}
) {
  const router = createMemoryRouter(path)
  const components: ComponentRegistry = { note: NoteBlock }

  function Provider({ children }: { children: React.ReactNode }) {
    return (
      <BacklitProvider router={router} endpoint="/backlit" components={components} {...props}>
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
