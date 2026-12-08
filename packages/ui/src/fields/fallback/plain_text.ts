/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * A value of any kind as plain text: a string stays, a number, a boolean or a
 * bigint becomes its string, `null` and `undefined` become empty, and each
 * other value becomes its JSON.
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
