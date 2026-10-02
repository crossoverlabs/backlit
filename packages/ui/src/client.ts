/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  ErrorResponse,
  LookupNode,
  Manifest,
  RedirectResponse,
  Response,
  SuccessResponse,
  ViewNode,
  ZoneNode,
} from '@backlit/contract'

import { E_REQUEST_FAILED } from './errors.ts'
import { stringifySearchParams } from './search_params.ts'
import type {
  BacklitClientContract,
  BacklitClientConfig,
  RequestOptions,
  SearchParams,
} from './types.ts'

/**
 * The headers one request's options add: the surface it renders into, when
 * it is not a page — `page` is the default reading of an absent header, so
 * it never travels.
 */
function headersOf(options: RequestOptions | undefined): Record<string, string> {
  const mode = options?.mode
  return mode === 'modal' || mode === 'drawer' ? { 'X-Backlit-Mode': mode } : {}
}

/** The request init for bare reads: absent entirely when no header rides. */
function initOf(options: RequestOptions | undefined): RequestInit | undefined {
  const headers = headersOf(options)
  return Object.keys(headers).length > 0 ? { headers } : undefined
}

/**
 * Serializes an address tail: the args in declared order, each its own
 * encoded segment ([[0094]], [[0098]]). The client never interprets the args
 * — it forwards them, and the host zips them against the declaration it
 * holds.
 */
function tail(args: string[] | undefined): string {
  return args === undefined || args.length === 0 ? '' : `/${args.map(encodeURIComponent).join('/')}`
}

/**
 * Serializes the search state onto the request URL, `?` included when the
 * state holds anything. The full state travels on every request, zone
 * requests included, so one URL reproduces the complete page.
 */
function query(search: SearchParams | undefined): string {
  if (search === undefined) {
    return ''
  }

  const text = stringifySearchParams(search)
  return text === '' ? '' : `?${text}`
}

const RESPONSE_KINDS = new Set(['success', 'redirect', 'refresh', 'error'])

/**
 * Requests one protocol response ([[0107]]). A JSON body with a valid `kind`
 * is the response, whatever the HTTP status — a missing address arrives as an
 * error response, and a redirect arrives with a `3xx` status and no
 * `Location` header. Anything else throws `E_REQUEST_FAILED`: the network
 * failed, or the body is not a protocol response.
 */
async function request(url: string, init?: RequestInit): Promise<Response> {
  const method = init?.method ?? 'GET'
  const response = await fetch(url, init).catch(() => undefined)

  if (response === undefined) {
    throw new E_REQUEST_FAILED([method, url, 'network failure'])
  }

  const body: unknown = await response.json().catch(() => undefined)
  if (
    typeof body === 'object' &&
    body !== null &&
    'kind' in body &&
    RESPONSE_KINDS.has((body as { kind: string }).kind)
  ) {
    return body as Response
  }

  throw new E_REQUEST_FAILED([method, url, `status ${response.status} without a protocol body`])
}

/**
 * Builds the default client: it fetches the manifest, views and zones from a
 * base URL and runs actions, nothing else. Caching, refreshing and rendering
 * all happen above it.
 */
export function createClient(config: BacklitClientConfig): BacklitClientContract {
  const base = config.baseUrl.replace(/\/+$/, '')

  return {
    // The manifest is not a protocol response, so the body rule does not
    // apply: any status outside `2xx` throws.
    async getManifest() {
      const url = `${base}/manifest`
      const response = await fetch(url).catch(() => undefined)
      if (response === undefined) {
        throw new E_REQUEST_FAILED(['GET', url, 'network failure'])
      }
      if (!response.ok) {
        throw new E_REQUEST_FAILED(['GET', url, `status ${response.status}`])
      }
      return (await response.json()) as Manifest
    },

    async getView(resource, view, args, search, options) {
      // The address is a fixed prefix and a positional tail ([[0094]]); a view
      // without params ends at its name. The search state rides behind it.
      const url = `${base}/${resource}/${view}${tail(args)}${query(search)}`
      const response = await request(url, initOf(options))

      return response as (SuccessResponse & { node: ViewNode }) | RedirectResponse | ErrorResponse
    },

    async getZone(resource, zone, args, id, search, options) {
      // The zone sits under a segment of its own for the reason a lookup
      // does: its name is never read as a view's ([[0208]]). The ID is not
      // part of the address, so it travels in a header.
      const url = `${base}/${resource}/zones/${zone}${tail(args)}${query(search)}`
      const response = await request(url, {
        headers: { 'X-Backlit-Zone-Id': id, ...headersOf(options) },
      })

      return response as (SuccessResponse & { node: ZoneNode }) | RedirectResponse | ErrorResponse
    },

    async runAction(resource, action, payload, args, options) {
      // The action sits under a segment of its own so it is never read as a
      // view name on the same resource's URL, and the method is what separates
      // a POST carrying a payload from a read. The args tail rides last, the
      // same way a view's does ([[0094]]).
      const url = `${base}/${resource}/actions/${action}${tail(args)}`

      return await request(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headersOf(options) },
        body: JSON.stringify(payload),
      })
    },

    async getLookup(resource, lookup, searchQuery, args, options) {
      // The lookup sits under a segment of its own for the reason an action
      // does: its name is never read as a view's on the same resource's URL.
      // The args are the address tail, the same as a view's ([[0154]]). The
      // search query is the rest of the request state, so it is in the URL,
      // sent even when empty, since an empty ask is a picker opened before
      // typing or a closed list, and the resolver returns a response for it
      // too.
      const url = `${base}/${resource}/lookups/${lookup}${tail(args)}?searchQuery=${encodeURIComponent(searchQuery)}`
      const response = await request(url, initOf(options))

      return response as (SuccessResponse & { node: LookupNode }) | ErrorResponse
    },
  }
}
