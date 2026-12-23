/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  ActionSuccessResponse,
  BacklitResponse,
  ErrorResponse,
  RedirectResponse,
  RefreshResponse,
  Slot,
  ViewSuccessResponse,
  ZoneAddress,
  ZoneNode,
  ZoneSuccessResponse,
} from '@usebacklit/protocol'

import packageJson from '../../package.json' with { type: 'json' }

/**
 * Creates and validates protocol `BacklitResponse` envelopes stamped with one
 * release version.
 *
 * @example
 * ```ts
 * const response = responseBuilder.viewSuccess([{ kind: 'callout', title: 'Paid' }])
 * ```
 */
// beacon-allow server-package-design: "Ship test factories when a consumer imports a class of the package to build on it, and uses that class in its own tests" — ResponseBuilder is a stateless response constructor with a default version and shared singleton (`responseBuilder`), so a separate factory adds no defaults.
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
   * const builder = new ResponseBuilder('0.4.0')
   * ```
   */
  constructor(version: string = packageJson.version) {
    this.#version = version
  }

  /**
   * Build a 200 success response carrying a view’s serialized nodes.
   *
   * @param content - Serialized protocol nodes for the view
   *
   * @example
   * ```ts
   * const response = responseBuilder.viewSuccess([{ kind: 'callout', title: 'Paid' }])
   * ```
   */
  viewSuccess(content: Slot): ViewSuccessResponse {
    return { backlit: this.#version, type: 'success', status: 200, content }
  }

  /**
   * Build a 200 success response carrying a single rendered `ZoneNode`.
   *
   * @param node - Serialized protocol `ZoneNode` for the zone
   *
   * @example
   * ```ts
   * const response = responseBuilder.zoneSuccess({
   *   kind: 'zone',
   *   address: { resource: 'invoices', zone: 'totals' },
   *   slots: { content: [] },
   * })
   * ```
   */
  zoneSuccess(node: ZoneNode): ZoneSuccessResponse {
    return { backlit: this.#version, type: 'success', status: 200, content: [node] }
  }

  /**
   * Build an empty 200 success response for an action.
   *
   * @example
   * ```ts
   * const response = responseBuilder.actionSuccess()
   * ```
   */
  actionSuccess(): ActionSuccessResponse {
    return { backlit: this.#version, type: 'success', status: 200 }
  }

  /**
   * Build a 200 redirect response pointing to a view address, omitting `args`
   * when empty.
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
      to: {
        resource,
        view,
        ...(args.length > 0 && { args: [...args] }),
      },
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
   * @param message - Optional summary message
   *
   * @example
   * ```ts
   * const response = responseBuilder.validationError({ note: ['Write at least 3 characters'] })
   * ```
   */
  validationError(fields: Record<string, string[]>, message?: string): ErrorResponse {
    return {
      backlit: this.#version,
      type: 'error',
      status: 422,
      ...(message !== undefined && { message }),
      fields,
    }
  }

  /**
   * Check whether an unknown value has the shape of a `BacklitResponse`
   * envelope.
   *
   * @param value - Value returned by a handler or middleware
   *
   * @example
   * ```ts
   * if (responseBuilder.isBacklitResponse(value)) {
   *   console.log(value.type)
   * }
   * ```
   */
  isBacklitResponse(value: unknown): value is BacklitResponse {
    const isNonArrayObject = typeof value === 'object' && value !== null && !Array.isArray(value)
    if (!isNonArrayObject) {
      return false
    }

    const candidate = value as Record<string, unknown>
    const isKnownResponseType =
      candidate.type === 'success' ||
      candidate.type === 'refresh' ||
      candidate.type === 'redirect' ||
      candidate.type === 'error'
    return (
      typeof candidate.backlit === 'string' &&
      isKnownResponseType &&
      typeof candidate.status === 'number'
    )
  }
}

/**
 * Shared Foundation response builder using the package’s release version.
 */
export const responseBuilder = new ResponseBuilder()
