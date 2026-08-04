/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ActionResponse, Manifest, ViewNode, ZoneNode } from '@backlit/contract'

import { E_REQUEST_FAILED } from './errors.ts'
import type { BacklitClientContract, BacklitClientConfig } from './types.ts'

/**
 * Serializes an address tail: the param values in declared order, each its own
 * encoded segment ([[0094]]). The client never interprets the values — it
 * forwards them, and the host zips them against the declaration it holds.
 */
function tail(params: string[] | undefined): string {
  return params === undefined || params.length === 0
    ? ''
    : `/${params.map(encodeURIComponent).join('/')}`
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

    async getView(resource, view, params) {
      // The address is a fixed prefix and a positional tail ([[0094]]); a view
      // without params ends at its name.
      const url = `${base}/${resource}/${view}${tail(params)}`
      const response = await fetch(url)

      // A missing view is an ordinary not-found, not a failure — the caller
      // renders it as such, distinct from a thrown fetch error.
      if (response.status === 404) {
        return null
      }

      if (!response.ok) {
        throw new E_REQUEST_FAILED(['GET', url, response.status])
      }

      return (await response.json()) as ViewNode
    },

    async getZone(resource, view, zone, params) {
      const url = `${base}/${resource}/${view}${tail(params)}`
      const response = await fetch(url, { headers: { 'X-Backlit-Zone': zone } })

      // No zone in the view carries that name — an ordinary not-found, the
      // same as a missing view, and distinct from a thrown fetch error.
      if (response.status === 404) {
        return null
      }

      if (!response.ok) {
        throw new E_REQUEST_FAILED(['GET', url, response.status])
      }

      return (await response.json()) as ZoneNode
    },

    async runAction(resource, action, payload, params) {
      // The action sits under a segment of its own so it is never read as a
      // view name on the same resource's URL, and the method is what separates
      // a POST carrying a payload from a read. The params tail rides last, the
      // same way a view's does ([[0094]]).
      const url = `${base}/${resource}/actions/${action}${tail(params)}`

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      // A failure is an answer and comes back as one. Every other failing
      // status means the payload never got as far as being judged — an unknown
      // action, a body the host would not take, an unexpected throw while
      // running — and none of those has anything to say next to a field.
      if (response.ok || response.status === 422) {
        return (await response.json()) as ActionResponse
      }

      throw new E_REQUEST_FAILED(['POST', url, response.status])
    },
  }
}
