/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { BacklitResponse } from '@usebacklit/protocol'

import { HttpData } from '../../src/main.ts'
import type {
  BodyparserContract,
  CookieOptions,
  CookiesContract,
  DeleteCookieOptions,
} from '../../src/types.ts'

/**
 * The cookies of a framework, in memory. `get` gives `null` for a cookie that
 * is not set. `set` keeps the value and the options as the jar gives them,
 * and `delete` removes the cookie.
 */
export class FakeCookiesAdapter implements CookiesContract {
  cookies = new Map<string, { value: string; options: CookieOptions }>()
  deleted = new Map<string, DeleteCookieOptions>()

  constructor(initial: Record<string, string> = {}) {
    for (const [name, value] of Object.entries(initial)) {
      this.cookies.set(name, { value, options: {} })
    }
  }

  get(name: string) {
    return this.cookies.get(name)?.value ?? null
  }

  set(name: string, value: string, options: CookieOptions) {
    this.cookies.set(name, { value, options })
  }

  delete(name: string, options: DeleteCookieOptions) {
    this.cookies.delete(name)
    this.deleted.set(name, options)
  }
}

/**
 * The bodyparser of a framework, over a raw body in memory. It parses the
 * body by its content type, as a framework does, and with the errors of the
 * Fetch API: JSON that is not valid rejects with a `SyntaxError`, and form
 * data that is not valid rejects with a `TypeError`. Form data gives an
 * object with the value of each field. A body of another content type gives
 * its text. `reads` counts each parse of the body.
 */
export class FakeBodyparserAdapter implements BodyparserContract {
  reads = 0
  #body: string
  #contentType: string

  constructor(body: string, contentType: string) {
    this.#body = body
    this.#contentType = contentType
  }

  async body() {
    this.reads++
    const request = new Response(this.#body, { headers: { 'content-type': this.#contentType } })
    if (this.#contentType.includes('json')) {
      return request.json()
    }
    if (
      this.#contentType.includes('multipart/form-data') ||
      this.#contentType.includes('application/x-www-form-urlencoded')
    ) {
      return Object.fromEntries(await request.formData())
    }
    return request.text()
  }
}

/**
 * An HTTP request as an adapter maps it to `ctx.http`, with a body, a content
 * type and cookies that the test gives. It gives `ctx.http` and the fakes
 * behind it.
 */
export function makeHttpRequest(
  options: {
    method?: string
    body?: string
    contentType?: string
    cookies?: Record<string, string>
  } = {}
) {
  const headers = new Headers()
  if (options.contentType !== undefined) {
    headers.set('content-type', options.contentType)
  }
  const cookies = new FakeCookiesAdapter(options.cookies)
  const bodyparser = new FakeBodyparserAdapter(options.body ?? '', options.contentType ?? '')
  const raw = { framework: 'fake' }
  const http = new HttpData({
    method: options.method ?? 'GET',
    url: new URL('https://example.com/backlit/views/invoices/index'),
    headers,
    ip: '203.0.113.7',
    cookies,
    bodyparser,
    raw,
  })
  return { http, cookies, bodyparser, raw }
}

/**
 * An HTTP request whose body the framework fails to read for a reason that is
 * not about the body, such as a lost connection. The bodyparser rejects with
 * the error that the test gives.
 */
export function makeHttpRequestWithFailingBody(failure: unknown) {
  const http = new HttpData({
    method: 'POST',
    url: new URL('https://example.com/backlit/actions/invoices/update'),
    headers: new Headers({ 'content-type': 'application/json' }),
    ip: undefined,
    cookies: new FakeCookiesAdapter(),
    bodyparser: {
      body: async () => {
        throw failure
      },
    },
    raw: undefined,
  })
  return { http }
}

/**
 * Each SSE event of the body of a reply, as the adapter writes it. It reads
 * the stream to its end.
 */
export async function readEvents(body: string | AsyncIterable<string>): Promise<string[]> {
  if (typeof body === 'string') {
    throw new TypeError('The reply is one response, not a stream')
  }
  const events: string[] = []
  for await (const event of body) {
    events.push(event)
  }
  return events
}

/**
 * One SSE event that holds a Backlit response.
 */
export function sseEvent(response: BacklitResponse): string {
  return `data: ${JSON.stringify(response)}\n\n`
}
