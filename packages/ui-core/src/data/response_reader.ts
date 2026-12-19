/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { BacklitResponse, ErrorResponse, Manifest, Slot } from '@usebacklit/protocol'

import { E_CALL_FAILED } from '../errors.ts'

/** The media type of a Backlit response (decision 0035). */
const BACKLIT_MEDIA_TYPE = 'application/vnd.backlit+json'

/**
 * Reads the HTTP response of one call of the Backlit server. A response
 * whose media type is not `application/vnd.backlit+json` is not a Backlit
 * response: it fails the call with its HTTP status and no message (decision
 * 0049). An `error` response fails the call with its status and its message.
 * A failed call throws `E_CALL_FAILED`.
 */
export class ResponseReader {
  readonly #response: Response

  constructor(response: Response) {
    this.#response = response
  }

  /** The manifest of the response of the manifest route. */
  async manifest(): Promise<Manifest> {
    const body = (await this.#readBody()) as Manifest | ErrorResponse
    if ('type' in body) {
      throw new E_CALL_FAILED(body.status, body.message)
    }
    return body
  }

  /**
   * The content of the response of a view. A `success` response with no
   * content, and a response of another type, give no content.
   */
  async viewContent(): Promise<Slot> {
    const response = await this.#readResponse()
    return response.type === 'success' ? (response.content ?? []) : []
  }

  /**
   * The content of the response of a zone. The server gives the zone node
   * in the content of a `success` response, and the zone shows the content
   * of that node. A response with no zone node gives no content.
   */
  async zoneContent(): Promise<Slot> {
    const response = await this.#readResponse()
    const [node] = response.type === 'success' ? (response.content ?? []) : []
    return node?.kind === 'zone' ? node.slots.content : []
  }

  /** The Backlit response in the body. An `error` response fails the call. */
  async #readResponse(): Promise<BacklitResponse> {
    const response = (await this.#readBody()) as BacklitResponse
    if (response.type === 'error') {
      throw new E_CALL_FAILED(response.status, response.message)
    }
    return response
  }

  /** The JSON of the body. A response that is not a Backlit response fails the call. */
  async #readBody(): Promise<Record<string, unknown>> {
    const [mediaType = ''] = (this.#response.headers.get('content-type') ?? '').split(';')
    if (mediaType.trim().toLowerCase() !== BACKLIT_MEDIA_TYPE) {
      throw new E_CALL_FAILED(this.#response.status)
    }

    let body: unknown
    try {
      body = await this.#response.json()
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new E_CALL_FAILED(this.#response.status)
      }
      throw error
    }

    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      throw new E_CALL_FAILED(this.#response.status)
    }

    return body as Record<string, unknown>
  }
}
