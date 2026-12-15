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
  /**
   * The `configure` callbacks, in the order of the calls
   */
  #callbacks: ((row: Row) => Options)[]

  /**
   * @param callbacks - The `configure` callbacks, in the order of the calls
   *
   * @example
   * ```ts
   * const recordOptions = new RecordOptions<Order, TextFieldRecordOptions>()
   * ```
   */
  constructor(callbacks: ((row: Row) => Options)[] = []) {
    this.#callbacks = callbacks
  }

  /**
   * A copy with one more callback, which reads the rows of `NextRow` too.
   *
   * @param callback - Gives the options of one record
   *
   * @example
   * ```ts
   * const next = recordOptions.with((order: Order) => ({ tone: 'danger' }))
   * ```
   */
  with<NextRow>(callback: (row: NextRow) => Options): RecordOptions<Row & NextRow, Options> {
    return new RecordOptions<Row & NextRow, Options>([...this.#callbacks, callback])
  }

  /**
   * A copy with the same callbacks.
   *
   * @example
   * ```ts
   * const copy = recordOptions.clone()
   * ```
   */
  clone(): RecordOptions<Row, Options> {
    return new RecordOptions([...this.#callbacks])
  }

  /**
   * The options of one record: each option that a callback returns for the
   * row, merged in order. An option that a callback returns as `undefined` is
   * left out.
   *
   * @param row - The record to give the options of
   *
   * @example
   * ```ts
   * const { tone } = recordOptions.forRow(order)
   * ```
   */
  forRow(row: Row): Partial<Options> {
    const merged: Record<string, unknown> = {}
    this.#callbacks.forEach((callback) => {
      Object.entries(callback(row)).forEach(([option, value]) => {
        /**
         * An option that the callback leaves undefined keeps the value of an
         * earlier callback
         */
        if (value === undefined) {
          return
        }

        merged[option] = value
      })
    })
    return merged as Partial<Options>
  }
}
