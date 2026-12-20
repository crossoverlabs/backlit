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
 */
export class InMemoryBodyParser {
  #body: string
  #contentType: string
  #promise: Promise<unknown> | undefined

  constructor(body: string, contentType: string) {
    this.#body = body
    this.#contentType = contentType
  }

  /**
   * Parse the body once and reuse the promise on subsequent calls.
   */
  body = (): Promise<unknown> => {
    this.#promise ??= this.#parse()
    return this.#promise
  }

  async #parse(): Promise<unknown> {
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
