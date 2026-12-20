/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * Parse an in-memory body with the Fetch API and cache the promise on first
 * read. Invalid JSON throws a `SyntaxError` and invalid form data throws a
 * `TypeError`. Return form fields as an object and other content as text.
 * Count every parse attempt, including failures, in `parseAttemptCount`.
 */
export class InMemoryBodyParser {
  parseAttemptCount = 0
  #body: string
  #contentType: string
  #promise: Promise<unknown> | undefined

  constructor(body: string, contentType: string) {
    this.#body = body
    this.#contentType = contentType
  }

  body = (): Promise<unknown> => {
    this.#promise ??= this.#parse()
    return this.#promise
  }

  async #parse(): Promise<unknown> {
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
