import type React from 'react'
import { onTestFinished, vi } from 'vitest'

import { BacklitProvider, useManifest, useViewAddress } from '../../src/main.ts'
import { createMemoryRouter } from '../../src/routers/memory_router.ts'

const BACKLIT = 'application/vnd.backlit+json'

/** The manifest of the fake app, titled "Acme admin". Its home view is `invoices.index`. */
const MANIFEST = {
  backlit: '0.4.0',
  title: 'Acme admin',
  home: { resource: 'invoices', view: 'index' },
  navigation: [],
}

/**
 * A fake Backlit server behind a function with the shape of `fetch`. It
 * answers `/backlit/manifest` with the manifest of the fake app. It holds
 * each request of a path that the test gives to `hold`, until the request is
 * aborted. Each URL that it gets goes into `calls`.
 */
export function fakeServer() {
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
    if (url !== '/backlit/manifest') {
      return new Response(null, { status: 404 })
    }
    return new Response(JSON.stringify(MANIFEST), { headers: { 'content-type': BACKLIT } })
  }) as typeof globalThis.fetch

  return {
    fetch,
    calls,
    /** Holds each next request of `url`. */
    hold(url: string) {
      held.add(url)
    },
  }
}

/**
 * Puts `fetch` in place of the `fetch` of the platform until the end of the
 * test.
 */
export function replacePlatformFetch(fetch: typeof globalThis.fetch): void {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'fetch')
  Object.defineProperty(globalThis, 'fetch', { configurable: true, writable: true, value: fetch })
  onTestFinished(() => {
    if (original !== undefined) {
      Object.defineProperty(globalThis, 'fetch', original)
    }
  })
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

/**
 * A `BacklitProvider` with the memory router at `path` and the endpoint
 * `/backlit`. It gives the provider only the props of `props`, so a prop
 * that the test leaves out takes its default.
 */
export function backlitAt(
  path: string,
  props: { fetch?: typeof globalThis.fetch; slowAfter?: number; basePath?: string } = {}
) {
  const router = createMemoryRouter(path)

  function Provider({ children }: { children: React.ReactNode }) {
    return (
      <BacklitProvider router={router} endpoint="/backlit" {...props}>
        {children}
      </BacklitProvider>
    )
  }

  return { Provider }
}
