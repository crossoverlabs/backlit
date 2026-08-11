/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  LookupNode,
  Manifest,
  Response,
  SuccessResponse,
  ViewNode,
  ZoneNode,
} from '@backlit/contract'

import { E_REQUEST_FAILED } from './errors.ts'
import type { BacklitClientContract, BacklitClientConfig } from './types.ts'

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
 * Builds the default client: it fetches the manifest, views and zones from a
 * base URL and runs actions, nothing else. Caching, refreshing and rendering
 * all happen above it.
 */
export function createClient(config: BacklitClientConfig): BacklitClientContract {
  const base = config.baseUrl.replace(/\/+$/, '')

  return {
    async getManifest() {
      const url = `${base}/manifest`
      const response = await fetch(url)
      if (!response.ok) {
        throw new E_REQUEST_FAILED(['GET', url, response.status])
      }
      return (await response.json()) as Manifest
    },

    async getView(resource, view, args) {
      // The address is a fixed prefix and a positional tail ([[0094]]); a view
      // without params ends at its name.
      const url = `${base}/${resource}/${view}${tail(args)}`
      const response = await fetch(url)

      // A missing view is an ordinary not-found, not a failure — the caller
      // renders it as such, distinct from a thrown fetch error.
      if (response.status === 404) {
        return null
      }

      if (!response.ok) {
        throw new E_REQUEST_FAILED(['GET', url, response.status])
      }

      return (await response.json()) as SuccessResponse & { node: ViewNode }
    },

    async getZone(resource, view, zone, args) {
      const url = `${base}/${resource}/${view}${tail(args)}`
      const response = await fetch(url, { headers: { 'X-Backlit-Zone': zone } })

      // No zone in the view carries that name — an ordinary not-found, the
      // same as a missing view, and distinct from a thrown fetch error.
      if (response.status === 404) {
        return null
      }

      if (!response.ok) {
        throw new E_REQUEST_FAILED(['GET', url, response.status])
      }

      return (await response.json()) as SuccessResponse & { node: ZoneNode }
    },

    async runAction(resource, action, payload, args) {
      // The action sits under a segment of its own so it is never read as a
      // view name on the same resource's URL, and the method is what separates
      // a POST carrying a payload from a read. The args tail rides last, the
      // same way a view's does ([[0094]]).
      const url = `${base}/${resource}/actions/${action}${tail(args)}`

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      // A validation error comes back as a response. Every other failing
      // status means the payload never got as far as being judged — an unknown
      // action, a body the host would not take, an unexpected throw while
      // running — and none of those has anything to say next to a field.
      if (response.ok || response.status === 422) {
        return (await response.json()) as Response
      }

      throw new E_REQUEST_FAILED(['POST', url, response.status])
    },

    async getLookup(resource, lookup, searchQuery) {
      // The lookup sits under a segment of its own for the reason an action
      // does: its name is never read as a view's on the same resource's URL.
      // The search query is the complete request state, so it is in the URL.
      // sent even when empty, since an empty ask is a picker opened before
      // typing and the resolver returns a response for it too.
      const url = `${base}/${resource}/lookups/${lookup}?searchQuery=${encodeURIComponent(searchQuery)}`
      const response = await fetch(url)

      // No lookup on the resource carries that name — an ordinary not-found,
      // distinct from a thrown fetch error.
      if (response.status === 404) {
        return null
      }

      if (!response.ok) {
        throw new E_REQUEST_FAILED(['GET', url, response.status])
      }

      return (await response.json()) as SuccessResponse & { node: LookupNode }
    },
  }
}
