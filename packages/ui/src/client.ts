/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Manifest, ViewNode } from '@backlit/contract'

import { E_REQUEST_FAILED } from './errors.ts'
import type { BacklitClient, BacklitClientConfig } from './types.ts'

/**
 * Creates the transport to a Backlit host. It knows only how to fetch the wire
 * payloads from a base URL; caching, refresh and rendering sit above it.
 */
export function createClient(config: BacklitClientConfig): BacklitClient {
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
  }
}
