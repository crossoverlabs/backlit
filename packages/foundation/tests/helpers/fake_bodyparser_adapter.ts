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
 * Parse an in-memory body with the Fetch API. Invalid JSON throws a
 * `SyntaxError` and invalid form data throws a `TypeError`. Return form
 * fields as an object and other content as text. Count every parse attempt,
 * including failures, in `parseAttemptCount`.
 */
export class FakeBodyparserAdapter implements BodyparserContract {
  parseAttemptCount = 0
  #body: string
  #contentType: string

  constructor(body: string, contentType: string) {
    this.#body = body
    this.#contentType = contentType
  }

  async body() {
    this.parseAttemptCount++
    const response = new Response(this.#body, { headers: { 'content-type': this.#contentType } })
    if (this.#contentType.includes('json')) {
      return response.json()
    }
    if (
      this.#contentType.includes('multipart/form-data') ||
      this.#contentType.includes('application/x-www-form-urlencoded')
    ) {
      return Object.fromEntries(await response.formData())
    }
    return response.text()
  }
}
