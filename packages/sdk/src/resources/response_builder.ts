/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  ErrorResponse,
  RedirectResponse,
  RefreshResponse,
  Slot,
  SuccessResponse,
  ZoneAddress,
} from '@usebacklit/protocol'

import packageJson from '../../package.json' with { type: 'json' }

/**
 * Internal builder that creates protocol `BacklitResponse` objects tagged with
 * the SDK package version from a single place.
 */
// beacon-allow server-code-placement: "The default is no abstraction. Duplicate code alone is not a reason to make one" — centralizing BacklitResponse envelope construction and `backlit` version stamping across responses.ts, zone_definition.ts, and action_definition.ts keeps wire-format changes in one place and prevents protocol drift across callers.
export class ResponseBuilder {
  /**
   * Package version stamped onto the `backlit` field of every response.
   */
  #version: string

  /**
   * @param version - Protocol release version stamped onto each response
   *
   * @example
   * ```ts
   * const builder = new ResponseBuilder()
   * ```
   */
  constructor(version: string = packageJson.version) {
    this.#version = version
  }

  /**
   * Build a 200 success response, optionally carrying serialized slot content.
   *
   * @param content - Serialized protocol nodes for a view or zone
   *
   * @example
   * ```ts
   * const response = responseBuilder.success([{ kind: 'callout', title: 'Paid' }])
   * ```
   */
  success(content?: Slot): SuccessResponse {
    /**
     * Omit `content` when the response carries no nodes.
     */
    if (content === undefined) {
      return { backlit: this.#version, type: 'success', status: 200 }
    }

    return { backlit: this.#version, type: 'success', status: 200, content }
  }

  /**
   * Build a 200 redirect response pointing to a view address.
   *
   * @param resource - Target resource name
   * @param view - Target view name
   * @param args - Target view arguments in parameter order
   *
   * @example
   * ```ts
   * const response = responseBuilder.redirectToView('invoices', 'show', ['7'])
   * ```
   */
  redirectToView(resource: string, view: string, args: readonly string[] = []): RedirectResponse {
    return {
      backlit: this.#version,
      type: 'redirect',
      status: 200,
      to: { resource, view, args: [...args] },
    }
  }

  /**
   * Build a 200 redirect response pointing to a URL outside Backlit.
   *
   * @param url - Destination URL
   *
   * @example
   * ```ts
   * const response = responseBuilder.redirectToUrl('https://example.com/billing')
   * ```
   */
  redirectToUrl(url: string): RedirectResponse {
    return {
      backlit: this.#version,
      type: 'redirect',
      status: 200,
      to: { url },
    }
  }

  /**
   * Build a 404 error response.
   *
   * @param message - Failure message (defaults to `'Not found'`)
   *
   * @example
   * ```ts
   * const response = responseBuilder.notFound('Invoice not found')
   * ```
   */
  notFound(message: string = 'Not found'): ErrorResponse {
    return this.error(message, 404)
  }

  /**
   * Build an error response with a message and HTTP status code.
   *
   * @param message - Failure message
   * @param status - HTTP status code (defaults to `400`)
   *
   * @example
   * ```ts
   * const response = responseBuilder.error('The invoice is already paid', 409)
   * ```
   */
  error(message: string, status: number = 400): ErrorResponse {
    return { backlit: this.#version, type: 'error', status, message }
  }

  /**
   * Build a 422 validation error response with messages grouped by field path.
   *
   * @param fields - Validation messages keyed by field path
   *
   * @example
   * ```ts
   * const response = responseBuilder.validationError({ note: ['Write at least 3 characters'] })
   * ```
   */
  validationError(fields: Record<string, string[]>): ErrorResponse {
    return { backlit: this.#version, type: 'error', status: 422, fields }
  }

  /**
   * Build a 200 refresh response that reloads the current view.
   *
   * @example
   * ```ts
   * const response = responseBuilder.refresh()
   * ```
   */
  refresh(): RefreshResponse {
    return { backlit: this.#version, type: 'refresh', status: 200 }
  }

  /**
   * Build a 200 refresh response that reloads the enclosing zone.
   *
   * @example
   * ```ts
   * const response = responseBuilder.refreshCurrentZone()
   * ```
   */
  refreshCurrentZone(): RefreshResponse {
    return { backlit: this.#version, type: 'refresh', status: 200, scope: 'zone' }
  }

  /**
   * Build a 200 refresh response targeting specific zone addresses, omitting
   * `args` on any address with an empty argument list.
   *
   * @param zones - Zone addresses to reload
   *
   * @example
   * ```ts
   * const response = responseBuilder.refreshZones([
   *   { resource: 'invoices', zone: 'payments', args: ['7'] },
   * ])
   * ```
   */
  refreshZones(zones: readonly ZoneAddress[]): RefreshResponse {
    return {
      backlit: this.#version,
      type: 'refresh',
      status: 200,
      zones: zones.map((zone) => ({
        resource: zone.resource,
        zone: zone.zone,
        ...(zone.args !== undefined && zone.args.length > 0 && { args: [...zone.args] }),
      })),
    }
  }
}

/**
 * Shared SDK response builder using the package's release version.
 */
export const responseBuilder = new ResponseBuilder()
