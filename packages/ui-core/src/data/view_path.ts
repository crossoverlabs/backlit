/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ViewEntryAddress, ViewTargetAddress } from '@usebacklit/protocol'

/**
 * The paths of the views under one base path. The path of a view is
 * `<base>/<resource>/<view>/<args...>`, and `<base>` alone is the home view
 * of the manifest.
 *
 * The app shows its views under `basePath`, such as `/admin`. The server
 * renders them under `<endpoint>/views`.
 *
 * ```ts
 * const paths = new ViewPath('/admin')
 * paths.addressOf('/admin/invoices/show/42', home) // { resource: 'invoices', view: 'show', args: ['42'] }
 * paths.pathOf({ resource: 'invoices', view: 'index' }) // '/admin/invoices/index'
 * ```
 */
export class ViewPath {
  /** The base path, with no `/` at its end. A base path of `/` is `''`. */
  readonly base: string

  constructor(base: string) {
    this.base = base.replace(/\/+$/, '')
  }

  /**
   * The view address of `pathname`, or `null` when `pathname` is not the path
   * of a view: it is outside the base path, it has a resource and no view, or
   * it is not valid percent-encoding. The base path alone gives `home`, and
   * `null` while there is no `home`.
   */
  addressOf(pathname: string, home: ViewEntryAddress | null): ViewTargetAddress | null {
    const isUnderBase = pathname === this.base || pathname.startsWith(`${this.base}/`)
    if (!isUnderBase) {
      return null
    }

    let segments: string[]
    try {
      segments = pathname
        .slice(this.base.length)
        .split('/')
        .filter((segment) => segment !== '')
        .map((segment) => decodeURIComponent(segment))
    } catch (error) {
      /**
       * A path that is not valid percent-encoding is not the path of a view
       */
      if (error instanceof URIError) {
        return null
      }
      throw error
    }

    const [resource, view, ...args] = segments
    if (resource === undefined) {
      return home === null ? null : { resource: home.resource, view: home.view, args: [] }
    }
    if (view === undefined) {
      return null
    }
    return { resource, view, args }
  }

  /** The path of the view at `address`, with each segment percent-encoded. */
  pathOf(address: ViewEntryAddress | ViewTargetAddress): string {
    const args = 'args' in address ? address.args : []
    return [this.base, address.resource, address.view, ...args]
      .map((segment, index) => (index === 0 ? segment : encodeURIComponent(segment)))
      .join('/')
  }
}
