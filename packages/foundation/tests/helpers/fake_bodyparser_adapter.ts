/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { BodyparserContract } from '../../src/types.ts'

/**
 * The bodyparser of a framework, over a raw body in memory. It parses the
 * body by its content type, as a framework does, and with the errors of the
 * Fetch API: JSON that is not valid rejects with a `SyntaxError`, and form
 * data that is not valid rejects with a `TypeError`. Form data gives an
 * object with the value of each field. A body of another content type gives
 * its text. `reads` counts each parse of the body.
 */
export class FakeBodyparserAdapter implements BodyparserContract {
  reads = 0
  #body: string
  #contentType: string

  constructor(body: string, contentType: string) {
    this.#body = body
    this.#contentType = contentType
  }

  async body() {
    this.reads++
    const request = new Response(this.#body, { headers: { 'content-type': this.#contentType } })
    if (this.#contentType.includes('json')) {
      return request.json()
    }
    if (
      this.#contentType.includes('multipart/form-data') ||
      this.#contentType.includes('application/x-www-form-urlencoded')
    ) {
      return Object.fromEntries(await request.formData())
    }
    return request.text()
  }
}
