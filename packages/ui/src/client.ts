/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ActionResult, Manifest, ViewNode, ZoneNode } from '@backlit/contract'

import { E_REQUEST_FAILED } from './errors.ts'
import type { BacklitClientContract, BacklitClientConfig } from './types.ts'

/**
 * Builds the default client: it fetches the manifest, views and zones from a
 * base URL and does nothing else. Caching, refreshing and rendering all happen
 * above it.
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

    async getView(resource, view, rowId) {
      // A row view's id is the last segment of its address ([[0093]]); a
      // collection view has none and the address ends at the view.
      const url = `${base}/${resource}/${view}${rowId === undefined ? '' : `/${rowId}`}`
      const response = await fetch(url)

      // A missing view is an ordinary not-found, not a failure — the caller
      // renders it as such, distinct from a thrown transport error.
      if (response.status === 404) {
        return null
      }

      if (!response.ok) {
        throw new E_REQUEST_FAILED(['GET', url, response.status])
      }

      return (await response.json()) as ViewNode
    },

    async getZone(resource, view, zoneId, rowId) {
      const url = `${base}/${resource}/${view}${rowId === undefined ? '' : `/${rowId}`}`
      const response = await fetch(url, { headers: { 'X-Backlit-Zone': zoneId } })

      // No zone in the view carries that id — an ordinary not-found, the same
      // as a missing view, and distinct from a thrown transport error.
      if (response.status === 404) {
        return null
      }

      if (!response.ok) {
        throw new E_REQUEST_FAILED(['GET', url, response.status])
      }

      return (await response.json()) as ZoneNode
    },

    async runAction(resource, action, payload, rowId) {
      // The action sits under a segment of its own so it is never read as a
      // view id on the same resource's URL, and the method is what separates a
      // submission from a read. A row action names its row last, the same way a
      // row view does ([[0093]]).
      const url = `${base}/${resource}/actions/${action}${rowId === undefined ? '' : `/${rowId}`}`

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      // A refusal is an answer and comes back as one. Every other failing
      // status means the payload never got as far as being judged — an unknown
      // action, a body the host would not take, a fault while running — and
      // none of those has anything to say next to a field.
      if (response.ok || response.status === 422) {
        return (await response.json()) as ActionResult
      }

      throw new E_REQUEST_FAILED(['POST', url, response.status])
    },
  }
}
