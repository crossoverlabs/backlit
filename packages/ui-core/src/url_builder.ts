/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ViewEntryAddress, ViewTargetAddress, ZoneTargetAddress } from '@usebacklit/protocol'

/**
 * Builds percent-encoded browser paths and Backlit server endpoint URLs from
 * protocol addresses under a given `basePath`.
 */
export class UrlBuilder {
  /** The base path with trailing slashes stripped. A base path of `/` becomes `''`. */
  readonly basePath: string

  constructor(basePath: string = '') {
    this.basePath = basePath.replace(/\/+$/, '')
  }

  /** Build a browser route path for a view: `<basePath>/<resource>/<view>/<args...>`. */
  viewPath(address: ViewEntryAddress | ViewTargetAddress): string {
    const args = 'args' in address ? (address.args ?? []) : []
    return this.#join([address.resource, address.view, ...args])
  }

  /** Build the server URL for the manifest: `<basePath>/manifest`. */
  manifestEndpoint(): string {
    return `${this.basePath}/manifest`
  }

  /** Build the server URL for a view: `<basePath>/views/<resource>/<view>/<args...>`. */
  viewEndpoint(address: ViewTargetAddress): string {
    return this.#join(['views', address.resource, address.view, ...(address.args ?? [])])
  }

  /** Build the server URL for a zone: `<basePath>/zones/<resource>/<zone>/<args...>`. */
  zoneEndpoint(address: ZoneTargetAddress): string {
    return this.#join(['zones', address.resource, address.zone, ...(address.args ?? [])])
  }

  #join(segments: readonly string[]): string {
    return [this.basePath, ...segments.map(encodeURIComponent)].join('/')
  }
}
