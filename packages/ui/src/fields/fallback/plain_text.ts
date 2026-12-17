/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * Return an empty string for null or undefined. Preserve strings, convert
 * numbers, booleans and bigints with `String`, and use JSON for other values.
 */
export class PlainText {
  #value: unknown

  constructor(value: unknown) {
    this.#value = value
  }

  toString(): string {
    const value = this.#value
    if (value === null || value === undefined) {
      return ''
    }
    if (typeof value === 'string') {
      return value
    }
    if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') {
      return String(value)
    }
    return JSON.stringify(value)
  }
}
