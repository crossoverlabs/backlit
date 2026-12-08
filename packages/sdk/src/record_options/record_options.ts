/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * The options that `configure((row) => ({ ... }))` gives each record of a
 * field, as the decision "Options for each record" gives. It keeps the
 * callbacks in the order of the `configure` calls, and an option that a later
 * callback returns wins.
 */
export class RecordOptions<Row, Options extends object> {
  #callbacks: ((row: Row) => Options)[]

  constructor(callbacks: ((row: Row) => Options)[] = []) {
    this.#callbacks = callbacks
  }

  /** A copy with one more callback, which reads the rows of `NextRow` too. */
  with<NextRow>(callback: (row: NextRow) => Options): RecordOptions<Row & NextRow, Options> {
    return new RecordOptions<Row & NextRow, Options>([...this.#callbacks, callback])
  }

  /** A copy with the same callbacks. */
  clone(): RecordOptions<Row, Options> {
    return new RecordOptions([...this.#callbacks])
  }

  /**
   * The options of one record: each option that a callback returns for the
   * row, merged in order. An option that a callback returns as `undefined` is
   * left out.
   */
  forRow(row: Row): Partial<Options> {
    const merged: Record<string, unknown> = {}
    for (const callback of this.#callbacks) {
      for (const [option, value] of Object.entries(callback(row))) {
        if (value !== undefined) {
          merged[option] = value
        }
      }
    }
    return merged as Partial<Options>
  }
}
