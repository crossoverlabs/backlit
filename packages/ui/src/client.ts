/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Manifest, ViewNode, ZoneNode } from '@backlit/contract'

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

    async getView(resource, view) {
      const url = `${base}/${resource}/${view}`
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

    async getZone(resource, view, zoneId) {
      const url = `${base}/${resource}/${view}`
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
  }
}
