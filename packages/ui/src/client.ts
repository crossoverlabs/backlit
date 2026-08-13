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
import type { BacklitClientContract, BacklitClientConfig, SearchParams } from './types.ts'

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
 * state holds anything. The full state travels on every request, partials
 * included, so one URL reproduces the complete page.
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

    async getView(resource, view, args, search) {
      // The address is a fixed prefix and a positional tail ([[0094]]); a view
      // without params ends at its name. The search state rides behind it.
      const url = `${base}/${resource}/${view}${tail(args)}${query(search)}`
      const response = await request(url)

      return response as (SuccessResponse & { node: ViewNode }) | RedirectResponse | ErrorResponse
    },

    async getZone(resource, view, zone, args, search) {
      const url = `${base}/${resource}/${view}${tail(args)}${query(search)}`
      const response = await request(url, { headers: { 'X-Backlit-Zone': zone } })

      return response as (SuccessResponse & { node: ZoneNode }) | RedirectResponse | ErrorResponse
    },

    async runAction(resource, action, payload, args) {
      // The action sits under a segment of its own so it is never read as a
      // view name on the same resource's URL, and the method is what separates
      // a POST carrying a payload from a read. The args tail rides last, the
      // same way a view's does ([[0094]]).
      const url = `${base}/${resource}/actions/${action}${tail(args)}`

      return await request(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
    },

    async getLookup(resource, lookup, searchQuery) {
      // The lookup sits under a segment of its own for the reason an action
      // does: its name is never read as a view's on the same resource's URL.
      // The search query is the complete request state, so it is in the URL,
      // sent even when empty, since an empty ask is a picker opened before
      // typing and the resolver returns a response for it too.
      const url = `${base}/${resource}/lookups/${lookup}?searchQuery=${encodeURIComponent(searchQuery)}`
      const response = await request(url)

      return response as (SuccessResponse & { node: LookupNode }) | ErrorResponse
    },
  }
}
