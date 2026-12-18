import type { Slot, ViewEntryAddress, ZoneNode } from '@usebacklit/protocol'

type TestResponse = {
  status?: number
  contentType?: string
  body: unknown
}

type RecordedRequest = {
  url: string
  signal: AbortSignal | null
  zoneId: string | null
}

/** A note block rendered by the test content probes. */
export type NoteNode = { kind: 'note'; text: string }

/** A card block with a `content` slot, so tests can nest zones inside a block. */
export type CardNode = { kind: 'card'; title: string; slots: { content: Slot } }

const BACKLIT_MEDIA_TYPE = 'application/vnd.backlit+json'

/** A `success` Backlit response with `content`. */
export function successResponse(content: Slot): TestResponse {
  return {
    contentType: BACKLIT_MEDIA_TYPE,
    body: { backlit: '0.4.0', type: 'success', status: 200, content },
  }
}

/** An `error` Backlit response with `status` and optional `message`. */
export function errorResponse(status: number, message?: string): TestResponse {
  return {
    status,
    contentType: BACKLIT_MEDIA_TYPE,
    body: {
      backlit: '0.4.0',
      type: 'error',
      status,
      ...(message === undefined ? {} : { message }),
    },
  }
}

/** Builds a manifest response with explicit overrides over minimal defaults. */
export function createManifestResponse(
  overrides: {
    title?: string
    home?: ViewEntryAddress
    navigation?: { label: string; to: ViewEntryAddress }[]
  } = {}
): TestResponse {
  return {
    contentType: BACKLIT_MEDIA_TYPE,
    body: {
      backlit: '0.4.0',
      title: overrides.title ?? 'App',
      home: overrides.home ?? { resource: 'invoices', view: 'index' },
      navigation: overrides.navigation ?? [],
    },
  }
}

/** A note block with the text `text`. */
export function noteBlock(text: string): Slot[number] {
  const node: NoteNode = { kind: 'note', text }
  return node as unknown as Slot[number]
}

/** A card block that wraps `content` in its `content` slot. */
export function cardBlock(title: string, content: Slot): Slot[number] {
  const node: CardNode = { kind: 'card', title, slots: { content } }
  return node as unknown as Slot[number]
}

/** A zone node with explicit resource, ID, args and inline content. */
export function zoneNode({
  id,
  resource,
  args,
  content,
}: {
  id: string
  resource: string
  args: string[]
  content: Slot
}): ZoneNode {
  return {
    kind: 'zone',
    id,
    address: { resource, zone: id, args },
    slots: { content },
  }
}

/**
 * Record requests and return the response configured for each URL.
 * Tests can delay responses and then send them in request order.
 */
export function createTestServer(initialResponses: Record<string, TestResponse>) {
  const responsesByUrl = new Map(Object.entries(initialResponses))
  const pendingResponsesByUrl = new Map<string, (() => void)[]>()
  const recordedRequests: RecordedRequest[] = []

  const fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    const signal = init?.signal ?? null
    recordedRequests.push({
      url,
      signal,
      zoneId: new Headers(init?.headers).get('x-backlit-zone-id'),
    })
    const response = responsesByUrl.get(url)
    if (response === undefined) {
      throw new Error(`The fake server has no response for ${url}`)
    }

    return new Promise<Response>((resolve, reject) => {
      const respond = () => {
        const serializedBody =
          typeof response.body === 'string' ? response.body : JSON.stringify(response.body)
        resolve(
          new Response(serializedBody, {
            status: response.status ?? 200,
            headers: { 'content-type': response.contentType ?? BACKLIT_MEDIA_TYPE },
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
    recordedRequests,
    /** Set the response for subsequent requests to this URL. */
    setResponse(url: string, response: TestResponse) {
      responsesByUrl.set(url, response)
    },
    /** Delay responses for this URL until the test sends them. */
    delayResponses(url: string) {
      pendingResponsesByUrl.set(url, pendingResponsesByUrl.get(url) ?? [])
    },
    /** Respond to the oldest pending request for this URL. */
    sendNextResponse(url: string) {
      const respond = pendingResponsesByUrl.get(url)?.shift()
      if (respond === undefined) {
        throw new Error(`No pending response for ${url}`)
      }
      respond()
    },
    /** The requests for `url`. */
    requestsForUrl(url: string) {
      return recordedRequests.filter((request) => request.url === url)
    },
  }
}
