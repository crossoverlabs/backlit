/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  BacklitResponse,
  ErrorResponse,
  Manifest,
  Slot,
  ViewTargetAddress,
  ZoneNode,
} from '@usebacklit/protocol'

import { E_CALL_FAILED } from '../errors.ts'
import { UrlBuilder } from '../url_builder.ts'

/** The media type of a Backlit response (decision 0035). */
const BACKLIT_MEDIA_TYPE = 'application/vnd.backlit+json'

/** The header that names the zone node being refreshed. */
const ZONE_ID_HEADER = 'x-backlit-zone-id'

/**
 * Fetches the manifest, views, and zones from the Backlit server.
 *
 * A response whose media type is not `application/vnd.backlit+json` fails
 * with its HTTP status and no message (decision 0049). A Backlit `error`
 * response fails with its status and message. Both throw `E_CALL_FAILED`.
 */
export class BacklitClient {
  readonly #urls: UrlBuilder
  readonly #fetch: typeof globalThis.fetch

  constructor(endpoint: string, fetch: typeof globalThis.fetch) {
    this.#urls = new UrlBuilder(endpoint)
    this.#fetch = (input, init) => fetch(input, init)
  }

  /** Fetch the app manifest from `<endpoint>/manifest`. */
  async getManifest(signal: AbortSignal): Promise<Manifest> {
    const response = await this.#fetch(this.#urls.manifestEndpoint(), { signal })
    const body = (await this.#readBody(response)) as Manifest | ErrorResponse
    if ('type' in body) {
      throw new E_CALL_FAILED(body.status, body.message)
    }
    return body
  }

  /**
   * Fetch a view from `<endpoint>/views/<resource>/<view>/<args...>`.
   * Returns an empty slot for responses without content.
   */
  async getView(address: ViewTargetAddress, signal: AbortSignal): Promise<Slot> {
    const response = await this.#readResponse(
      await this.#fetch(this.#urls.viewEndpoint(address), { signal })
    )
    return response.type === 'success' ? (response.content ?? []) : []
  }

  /**
   * Fetch a zone from `<endpoint>/zones/<resource>/<zone>/<args...>`.
   * Returns the content of the returned zone node, or an empty slot.
   */
  async getZone(node: ZoneNode, signal: AbortSignal): Promise<Slot> {
    const response = await this.#readResponse(
      await this.#fetch(this.#urls.zoneEndpoint(node.address), {
        signal,
        headers: { [ZONE_ID_HEADER]: node.id },
      })
    )
    const [zoneNode] = response.type === 'success' ? (response.content ?? []) : []
    return zoneNode?.kind === 'zone' ? zoneNode.slots.content : []
  }

  /** Decode a Backlit response and throw `E_CALL_FAILED` on `error` responses. */
  async #readResponse(response: Response): Promise<BacklitResponse> {
    const payload = (await this.#readBody(response)) as BacklitResponse
    if (payload.type === 'error') {
      throw new E_CALL_FAILED(payload.status, payload.message)
    }
    return payload
  }

  /** Verify the Backlit media type and parse a JSON object body. */
  async #readBody(response: Response): Promise<Record<string, unknown>> {
    const [mediaType = ''] = (response.headers.get('content-type') ?? '').split(';')
    if (mediaType.trim().toLowerCase() !== BACKLIT_MEDIA_TYPE) {
      throw new E_CALL_FAILED(response.status)
    }

    let body: unknown
    try {
      body = await response.json()
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new E_CALL_FAILED(response.status)
      }
      throw error
    }

    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      throw new E_CALL_FAILED(response.status)
    }

    return body as Record<string, unknown>
  }
}
